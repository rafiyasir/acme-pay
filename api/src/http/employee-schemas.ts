import { z } from 'zod';
import type { StoredEmployee } from '../application/ports/employee-repository.js';
import { COUNTRIES, COUNTRY_CURRENCY } from '../domain/countries.js';
import { EMPLOYMENT_TYPES, JOB_TITLES, TITLE_DEPARTMENT } from '../domain/job-titles.js';

// Shape and allowed values only. Lengths, email, dates and salary range are domain rules.
// Strict, so a client that sends a derived field like currency learns it is not accepted.
export const createEmployeeBody = z.strictObject(
  {
    // The meta values only describe the fields in the API docs. They check nothing.
    fullName: z.string().meta({ example: 'Asha Rao' }),
    email: z.string().meta({ example: 'asha.rao@acme.example' }),
    jobTitle: z.enum(JOB_TITLES).meta({ example: 'Software Engineer' }),
    country: z.enum(COUNTRIES).meta({ example: 'IN' }),
    employmentType: z.enum(EMPLOYMENT_TYPES).meta({ example: 'full-time' }),
    hireDate: z.string().meta({ format: 'date', example: '2024-03-14' }),
    salary: z.number().meta({ type: 'integer', example: 1_840_000 }),
  },
  // Returning undefined keeps Zod's own message, used for unknown fields.
  {
    error: (issue) =>
      issue.code === 'invalid_type' ? 'Request body must be a JSON object' : undefined,
  },
);

// A field left out is not changed.
export const updateEmployeeBody = createEmployeeBody
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Send at least one field to change');

// Checked here so that Postgres never receives text it cannot read as a UUID.
export const employeeParams = z.object({ id: z.uuid() });

export const money = z.object({
  amount: z.int(),
  currency: z.enum(Object.values(COUNTRY_CURRENCY)),
});

export const employeeResponse = z.object({
  id: z.uuid(),
  code: z.string(),
  fullName: z.string(),
  email: z.string(),
  jobTitle: z.enum(JOB_TITLES),
  department: z.enum(Object.values(TITLE_DEPARTMENT)),
  country: z.enum(COUNTRIES),
  employmentType: z.enum(EMPLOYMENT_TYPES),
  hireDate: z.string().meta({ format: 'date' }),
  salary: money,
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
