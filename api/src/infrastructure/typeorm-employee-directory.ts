import type { EventEmitter } from 'node:events';
import type { DataSource } from 'typeorm';
import type {
  DirectoryDetail,
  DirectoryRow,
  EmployeeDirectory,
  EmployeeExportQuery,
  EmployeeFilters,
  EmployeeListQuery,
} from '../application/ports/employee-directory.js';
import type { StoredEmployee } from '../application/ports/employee-repository.js';
import { COUNTRIES, COUNTRY_CURRENCY } from '../domain/countries.js';
import {
  DEPARTMENTS,
  JOB_TITLES,
  TITLE_DEPARTMENT,
  type Department,
} from '../domain/job-titles.js';
import { toStoredEmployee, type EmployeeRow } from './employee-schema.js';
import { scoredEmployees, VS_MEDIAN_PERCENT } from './scored-employees.js';

// Departments are not stored, so they are filtered through their job titles (E4).
function titlesIn(departments: Department[]) {
  return JOB_TITLES.filter((title) => departments.includes(TITLE_DEPARTMENT[title]));
}

// hire_date is read as text, so pg does not turn it into a Date in local time.
const EMPLOYEE_COLUMNS = `
  id, code, full_name AS "fullName", email, job_title AS "jobTitle", country,
  employment_type AS "employmentType", hire_date::text AS "hireDate", salary,
  median AS "groupMedian", ${VS_MEDIAN_PERCENT} AS "vsMedianPercent",
  pay_position AS "payPosition"
`;

const DETAIL_COLUMNS = `
  ${EMPLOYEE_COLUMNS}, headcount::int AS "groupHeadcount",
  min_salary AS "groupMin", max_salary AS "groupMax"
`;

// In a LIKE pattern %, _ and \ have a special meaning. A backslash in front makes them ordinary.
function escapeLike(text: string) {
  return text.replace(/[\\%_]/g, '\\$&');
}

// Adds a value to the list and returns its placeholder, such as $3.
function placeholdersFor(params: unknown[]) {
  return (value: unknown) => `$${params.push(value)}`;
}

// Builds the WHERE clause. Values are always passed as parameters, never put into the SQL text.
function filterClause(filters: EmployeeFilters) {
  const { search, countries, departments, jobTitles, positions, outliersOnly } = filters;
  const params: unknown[] = [];
  const conditions: string[] = [];
  const param = placeholdersFor(params);

  if (search) {
    const pattern = param(`%${escapeLike(search)}%`);
    conditions.push(
      `(full_name ILIKE ${pattern} OR email ILIKE ${pattern} OR code ILIKE ${pattern})`,
    );
  }
  if (countries.length > 0) {
    conditions.push(`country = ANY(${param(countries)})`);
  }
  if (departments.length > 0) {
    conditions.push(`job_title = ANY(${param(titlesIn(departments))})`);
  }
  if (jobTitles.length > 0) {
    conditions.push(`job_title = ANY(${param(jobTitles)})`);
  }
  if (positions.length > 0) {
    conditions.push(`pay_position = ANY(${param(positions)})`);
  }
  if (outliersOnly) {
    conditions.push('is_outlier');
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { where, params };
}

const SCORED_EMPLOYEES = scoredEmployees();

// Postgres cannot tell the group from an id, so it is looked up to avoid computing every group.
const SCORED_GROUP_OF_ID = scoredEmployees(
  'WHERE (country, job_title) = (SELECT country, job_title FROM employees WHERE id = $1)',
);

type ScoredRow = EmployeeRow & Omit<DirectoryRow, keyof StoredEmployee>;

function toDirectoryRow(row: ScoredRow): DirectoryRow {
  const { groupMedian, vsMedianPercent, payPosition, ...employeeRow } = row;
  return { ...toStoredEmployee(employeeRow), groupMedian, vsMedianPercent, payPosition };
}

type DetailRow = ScoredRow & Omit<DirectoryDetail, keyof DirectoryRow>;

function toDirectoryDetail(row: DetailRow): DirectoryDetail {
  const { groupHeadcount, groupMin, groupMax, ...scoredRow } = row;
  return { ...toDirectoryRow(scoredRow), groupHeadcount, groupMin, groupMax };
}

const SORT_COLUMNS: Record<EmployeeExportQuery['sort'], string> = {
  name: 'lower(full_name)',
  hireDate: 'hire_date',
  salary: 'salary',
  vsMedian: 'vs_median',
};

const COUNTRIES_BY_CURRENCY = COUNTRIES.toSorted((a, b) =>
  COUNTRY_CURRENCY[a].localeCompare(COUNTRY_CURRENCY[b]),
);

function orderClause(
  { sort, order }: EmployeeExportQuery,
  param: ReturnType<typeof placeholdersFor>,
) {
  const direction = order === 'desc' ? 'DESC' : 'ASC';
  // The code breaks ties, so a row never appears on two pages.
  const columns = [`${SORT_COLUMNS[sort]} ${direction}`, 'code'];

  // Amounts in different currencies are not comparable (S6), so each currency stays together.
  if (sort === 'salary') {
    columns.unshift(`array_position(${param(COUNTRIES_BY_CURRENCY)}::text[], country)`);
  }
  return `ORDER BY ${columns.join(', ')}`;
}

export class TypeormEmployeeDirectory implements EmployeeDirectory {
  constructor(
    private readonly dataSource: DataSource,
    private readonly exportBatchSize = 1000,
  ) {}

  async countByFilterOption(filters: EmployeeFilters) {
    // Each list applies every filter except its own.
    const [byCountry, byTitle, byTitleForDepartments] = await Promise.all([
      this.countBy('country', { ...filters, countries: [] }),
      this.countBy('job_title', { ...filters, jobTitles: [] }),
      this.countBy('job_title', { ...filters, departments: [] }),
    ]);
    const departmentCount = (department: Department) =>
      titlesIn([department]).reduce(
        (sum, title) => sum + (byTitleForDepartments.get(title) ?? 0),
        0,
      );

    return {
      countries: COUNTRIES.map((value) => ({ value, count: byCountry.get(value) ?? 0 })),
      jobTitles: JOB_TITLES.map((value) => ({ value, count: byTitle.get(value) ?? 0 })),
      departments: DEPARTMENTS.map((value) => ({ value, count: departmentCount(value) })),
    };
  }

  async findById(id: string) {
    const rows: DetailRow[] = await this.dataSource.query(
      `${SCORED_GROUP_OF_ID} SELECT ${DETAIL_COLUMNS} FROM scored WHERE id = $1`,
      [id],
    );
    return rows.length > 0 ? toDirectoryDetail(rows[0]) : null;
  }

  async list(query: EmployeeListQuery) {
    const { where, params } = filterClause(query);
    const [{ total }] = await this.dataSource.query(
      `${SCORED_EMPLOYEES} SELECT count(*)::int AS total FROM scored ${where}`,
      params,
    );
    // The page query takes more parameters than the count query, so it gets its own list.
    const pageParams = [...params];
    const param = placeholdersFor(pageParams);
    const rows: ScoredRow[] = await this.dataSource.query(
      `${SCORED_EMPLOYEES}
       SELECT ${EMPLOYEE_COLUMNS} FROM scored ${where}
       ${orderClause(query, param)}
       LIMIT ${param(query.pageSize)} OFFSET ${param((query.page - 1) * query.pageSize)}`,
      pageParams,
    );

    return { rows: rows.map(toDirectoryRow), total: total as number };
  }

  // A cursor reads one result bit by bit: all batches see the same data, and only one is in memory.
  async *exportRows(query: EmployeeExportQuery) {
    const { where, params } = filterClause(query);
    const orderBy = orderClause(query, placeholdersFor(params));
    const runner = this.dataSource.createQueryRunner();
    const connection: EventEmitter = await runner.connect();
    // A connection lost between two batches says why only here. The next statement just fails.
    let lostBecause: Error | undefined;
    const rememberLoss = (error: Error) => {
      lostBecause ??= error;
    };
    connection.on('error', rememberLoss);
    try {
      // A cursor only lives inside a transaction.
      await runner.startTransaction();
      await runner.query(
        `DECLARE export_rows NO SCROLL CURSOR FOR
         ${SCORED_EMPLOYEES} SELECT ${EMPLOYEE_COLUMNS} FROM scored ${where} ${orderBy}`,
        params,
      );
      while (true) {
        const rows: ScoredRow[] = await runner.query(
          `FETCH ${this.exportBatchSize} FROM export_rows`,
        );
        if (rows.length === 0) return;
        yield rows.map(toDirectoryRow);
      }
    } catch (error) {
      throw lostBecause ?? error;
    } finally {
      connection.off('error', rememberLoss);
      // Nothing was changed, so rolling back only closes the cursor. It also runs when the reader
      // stops early. It fails only on a lost connection, and that must not replace the reason.
      if (runner.isTransactionActive) await runner.rollbackTransaction().catch(() => {});
      await runner.release();
    }
  }

  private async countBy(column: 'country' | 'job_title', filters: EmployeeFilters) {
    const { where, params } = filterClause(filters);
    const rows: { value: string; count: number }[] = await this.dataSource.query(
      `${SCORED_EMPLOYEES}
       SELECT ${column} AS value, count(*)::int AS count FROM scored ${where}
       GROUP BY ${column}`,
      params,
    );
    return new Map(rows.map(({ value, count }) => [value, count]));
  }
}
