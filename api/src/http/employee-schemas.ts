import { z } from 'zod';
import type { StoredEmployee } from '../application/ports/employee-repository.js';
import type { Country } from '../domain/countries.js';
import type { EmploymentType, JobTitle } from '../domain/job-titles.js';

// Shape only. The business rules (lengths, email, dates, salary range) live in the domain.
export const createEmployeeBody = z.object({
  fullName: z.string(),
  email: z.string(),
  jobTitle: z.custom<JobTitle>((value) => typeof value === 'string'),
  country: z.custom<Country>((value) => typeof value === 'string'),
  employmentType: z.custom<EmploymentType>((value) => typeof value === 'string'),
  hireDate: z.string(),
  salary: z.number(),
});

export type EmployeeResponse = ReturnType<typeof toEmployeeResponse>;

export function toEmployeeResponse({ employee, code }: StoredEmployee) {
  return {
    id: employee.id,
    code,
    fullName: employee.fullName,
    email: employee.email,
    jobTitle: employee.jobTitle,
    department: employee.department,
    country: employee.country,
    employmentType: employee.employmentType,
    hireDate: employee.hireDate,
    salary: { amount: employee.salary.amount, currency: employee.salary.currency },
  };
}
