import type { DataSource } from 'typeorm';
import type { EmployeeListQuery } from '../application/ports/employee-directory.js';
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

export class TypeormEmployeeDirectory {
  constructor(private readonly dataSource: DataSource) {}

  async list({ departments }: EmployeeListQuery) {
    const rows: EmployeeRow[] = await this.dataSource.query(
      `SELECT ${EMPLOYEE_COLUMNS} FROM employees WHERE job_title = ANY($1)`,
      [titlesIn(departments)],
    );

    return { rows: rows.map(toStoredEmployee) };
  }
}
