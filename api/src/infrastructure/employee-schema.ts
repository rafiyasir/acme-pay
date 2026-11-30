import { EntitySchema } from 'typeorm';
import type { Country } from '../domain/countries.js';
import { Employee } from '../domain/employee.js';
import type { EmploymentType, JobTitle } from '../domain/job-titles.js';

export type EmployeeRow = {
  id: string;
  code: string;
  fullName: string;
  email: string;
  jobTitle: JobTitle;
  country: Country;
  employmentType: EmploymentType;
  hireDate: string;
  salary: number;
};

// A schema object instead of decorators: tsx and Vitest do not emit decorator metadata.
export const employeeSchema = new EntitySchema<EmployeeRow>({
  name: 'Employee',
  tableName: 'employees',
  columns: {
    id: { type: 'uuid', primary: true },
    code: { type: 'text' },
    fullName: { type: 'text', name: 'full_name' },
    email: { type: 'text' },
    jobTitle: { type: 'text', name: 'job_title' },
    country: { type: 'text' },
    employmentType: { type: 'text', name: 'employment_type' },
    hireDate: { type: 'date', name: 'hire_date' },
    salary: { type: 'integer' },
  },
});

// No code here: the database assigns it. Department and currency are derived, so not stored.
export function toRow(employee: Employee): Omit<EmployeeRow, 'code'> {
  return {
    id: employee.id,
    fullName: employee.fullName,
    email: employee.email,
    jobTitle: employee.jobTitle,
    country: employee.country,
    employmentType: employee.employmentType,
    hireDate: employee.hireDate,
    salary: employee.salary.amount,
  };
}

export function toStoredEmployee({ id, code, ...input }: EmployeeRow) {
  return { employee: Employee.restore(id, input), code };
}
