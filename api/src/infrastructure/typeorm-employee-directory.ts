import type { DataSource } from 'typeorm';
import type {
  DirectoryDetail,
  DirectoryRow,
  EmployeeDirectory,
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

// Departments are not stored, so they are filtered through their job titles (E4).
function titlesIn(departments: Department[]) {
  return JOB_TITLES.filter((title) => departments.includes(TITLE_DEPARTMENT[title]));
}

// hire_date is read as text, so pg does not turn it into a Date in local time.
const EMPLOYEE_COLUMNS = `
  id, code, full_name AS "fullName", email, job_title AS "jobTitle", country,
  employment_type AS "employmentType", hire_date::text AS "hireDate", salary,
  median AS "groupMedian", round((vs_median * 100)::numeric, 1)::float8 AS "vsMedianPercent",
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

// Group statistics cover every employee of a group, so search and filters never change a median (P3).
// `groupCondition` may only leave out whole groups, never members of one.
function scoredEmployees(groupCondition = '') {
  return `
  WITH group_stats AS (
    SELECT job_title, country, count(*) AS headcount,
      min(salary) AS min_salary, max(salary) AS max_salary,
      percentile_cont(0.25) WITHIN GROUP (ORDER BY salary) AS p25,
      percentile_cont(0.5) WITHIN GROUP (ORDER BY salary) AS median,
      percentile_cont(0.75) WITHIN GROUP (ORDER BY salary) AS p75
    FROM employees
    ${groupCondition}
    GROUP BY job_title, country
  ),
  scored AS (
    SELECT employees.*, headcount, min_salary, max_salary,
      median, (salary - median) / median AS vs_median,
      -- Compared as salary * 100 against median * 102, which is exact, unlike median * 1.02.
      -- float8, because a large salary times 100 does not fit in an integer.
      CASE
        WHEN salary * 100::float8 > median * 102 THEN 'above'
        WHEN salary * 100::float8 < median * 98 THEN 'below'
        ELSE 'at'
      END AS pay_position,
      -- A group needs 5 or more people before anyone counts as an outlier (P6).
      headcount >= 5
        AND (salary < p25 - 1.5 * (p75 - p25) OR salary > p75 + 1.5 * (p75 - p25)) AS is_outlier
    FROM employees
    JOIN group_stats USING (job_title, country)
  )
`;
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

const SORT_COLUMNS: Record<EmployeeListQuery['sort'], string> = {
  name: 'lower(full_name)',
  hireDate: 'hire_date',
  salary: 'salary',
  vsMedian: 'vs_median',
};

const COUNTRIES_BY_CURRENCY = COUNTRIES.toSorted((a, b) =>
  COUNTRY_CURRENCY[a].localeCompare(COUNTRY_CURRENCY[b]),
);

function orderClause(
  { sort, order }: EmployeeListQuery,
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
  constructor(private readonly dataSource: DataSource) {}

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
