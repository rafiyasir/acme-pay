import type { DataSource } from 'typeorm';
import type {
  EmployeeFilters,
  EmployeeListQuery,
} from '../application/ports/employee-directory.js';
import { TITLE_DEPARTMENT, type Department, type JobTitle } from '../domain/job-titles.js';
import { toStoredEmployee, type EmployeeRow } from './employee-schema.js';

const JOB_TITLES = Object.keys(TITLE_DEPARTMENT) as JobTitle[];

// Departments are not stored, so they are filtered through their job titles (E4).
function titlesIn(departments: Department[]) {
  return JOB_TITLES.filter((title) => departments.includes(TITLE_DEPARTMENT[title]));
}

// hire_date is read as text, so pg does not turn it into a Date in local time.
const EMPLOYEE_COLUMNS = `
  id, code, full_name AS "fullName", email, job_title AS "jobTitle", country,
  employment_type AS "employmentType", hire_date::text AS "hireDate", salary
`;

// In a LIKE pattern %, _ and \ have a special meaning. A backslash in front makes them ordinary.
function escapeLike(text: string) {
  return text.replace(/[\\%_]/g, '\\$&');
}

// Builds the WHERE clause. Values are always passed as parameters, never put into the SQL text.
function filterClause(filters: EmployeeFilters) {
  const { search, countries, departments, jobTitles } = filters;
  const params: unknown[] = [];
  const conditions: string[] = [];
  const param = (value: unknown) => `$${params.push(value)}`;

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

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { where, params };
}

export class TypeormEmployeeDirectory {
  constructor(private readonly dataSource: DataSource) {}

  async list(query: EmployeeListQuery) {
    const { where, params } = filterClause(query);
    const [{ total }] = await this.dataSource.query(
      `SELECT count(*)::int AS total FROM employees ${where}`,
      params,
    );
    const rows: EmployeeRow[] = await this.dataSource.query(
      `SELECT ${EMPLOYEE_COLUMNS} FROM employees ${where}
       ORDER BY full_name, code
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, query.pageSize, (query.page - 1) * query.pageSize],
    );

    return { rows: rows.map(toStoredEmployee), total: total as number };
  }
}
