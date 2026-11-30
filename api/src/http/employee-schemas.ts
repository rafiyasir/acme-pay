import { z } from 'zod';
import type { StoredEmployee } from '../application/ports/employee-repository.js';
import { COUNTRY_CURRENCY, type Country } from '../domain/countries.js';
import { EMPLOYMENT_TYPES, TITLE_DEPARTMENT, type JobTitle } from '../domain/job-titles.js';

const countries = Object.keys(COUNTRY_CURRENCY) as Country[];
const jobTitles = Object.keys(TITLE_DEPARTMENT) as JobTitle[];

// Shape and allowed values only. Lengths, email, dates and salary range are domain rules.
// Strict, so a client that sends a derived field like currency learns it is not accepted.
export const createEmployeeBody = z.strictObject(
  {
    fullName: z.string(),
    email: z.string(),
    jobTitle: z.enum(jobTitles),
    country: z.enum(countries),
    employmentType: z.enum(EMPLOYMENT_TYPES),
    hireDate: z.string(),
    salary: z.number(),
  },
  // Returning undefined keeps Zod's own message, used for unknown fields.
  {
    error: (issue) =>
      issue.code === 'invalid_type' ? 'Request body must be a JSON object' : undefined,
  },
);

// Checked here so that Postgres never receives text it cannot read as a UUID.
export const employeeParams = z.object({ id: z.uuid() });

export const employeeResponse = z.object({
  id: z.uuid(),
  code: z.string(),
  fullName: z.string(),
  email: z.string(),
  jobTitle: z.enum(jobTitles),
  department: z.enum(Object.values(TITLE_DEPARTMENT)),
  country: z.enum(countries),
  employmentType: z.enum(EMPLOYMENT_TYPES),
  hireDate: z.string(),
  salary: z.object({ amount: z.number(), currency: z.enum(Object.values(COUNTRY_CURRENCY)) }),
});

// The route and the docs share this type, so a change to one fails to compile until the other follows.
export type EmployeeResponse = z.infer<typeof employeeResponse>;

export function toEmployeeResponse({ employee, code }: StoredEmployee): EmployeeResponse {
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
