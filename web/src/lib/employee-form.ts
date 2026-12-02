import { z } from 'zod';
import type { ApiError } from '@/api/client';
import type { EmployeeBody, EmployeeDetail } from '@/api/employees';
import { EMPLOYMENT_TYPES } from './options';
import type { ReferenceData } from '@/api/reference-data';

// Only the cheap, obvious checks. The API checks every rule and its messages are shown as they are.
export function employeeFormSchema(reference: ReferenceData) {
  return z
    .object({
      fullName: z.string().trim().min(1, 'Enter the full name.'),
      email: z.string().trim().min(1, 'Enter the work email.'),
      jobTitle: z.string().min(1, 'Choose a job title.'),
      country: z.string().min(1, 'Choose a country.'),
      employmentType: z.enum(EMPLOYMENT_TYPES),
      hireDate: z.string().min(1, 'Enter the hire date.'),
      salary: z.string(),
    })
    .superRefine((values, ctx) => {
      if (parseSalary(values.salary) !== null) {
        return;
      }
      const currency = currencyOf(reference, values.country);
      const message = values.salary.trim()
        ? 'Enter the salary as a whole number.'
        : currency
          ? `Enter the salary in ${currency}.`
          : 'Enter the gross annual salary.';
      ctx.addIssue({ code: 'custom', path: ['salary'], message });
    });
}

export type EmployeeFormValues = z.infer<ReturnType<typeof employeeFormSchema>>;

// The form has checked the salary, so it is a number here.
function salaryOf(values: EmployeeFormValues) {
  return parseSalary(values.salary)!;
}

export function newEmployeeOf(values: EmployeeFormValues): EmployeeBody {
  return {
    fullName: values.fullName.trim(),
    email: values.email.trim(),
    jobTitle: values.jobTitle,
    country: values.country,
    employmentType: values.employmentType,
    hireDate: values.hireDate,
    salary: salaryOf(values),
  };
}

// Only what differs from the saved employee. A new country always travels with its salary (S5).
export function changesOf(values: EmployeeFormValues, employee: EmployeeDetail) {
  const now = newEmployeeOf(values);
  const before: EmployeeBody = { ...employee, salary: employee.salary.amount };
  const changes: Partial<EmployeeBody> = {};

  for (const field of Object.keys(now) as (keyof EmployeeBody)[]) {
    if (now[field] !== before[field]) {
      Object.assign(changes, { [field]: now[field] });
    }
  }
  if (changes.country) {
    // The amount was entered on purpose, even if the number is the same (spec 05, decision 2).
    changes.salary = now.salary;
  }
  return changes;
}

export function currencyOf(reference: ReferenceData, country: string) {
  return reference.countries.find((item) => item.code === country)?.currency;
}

export function departmentOf(reference: ReferenceData, jobTitle: string) {
  return reference.jobTitles.find((item) => item.name === jobTitle)?.department ?? '';
}

// Digits with separators, as typed or as shown. Anything else, such as decimals, is not a salary (S3).
export function parseSalary(text: string) {
  if (!/^[\d,\s]+$/.test(text)) {
    return null;
  }
  const digits = text.replace(/\D/g, '');
  return digits ? Number(digits) : null;
}

export interface FieldMessage {
  field: keyof EmployeeFormValues;
  message: string;
}

// The fields in the order they appear, so the first one in error gets the focus.
const FIELD_ORDER: readonly (keyof EmployeeFormValues)[] = [
  'fullName',
  'email',
  'jobTitle',
  'country',
  'hireDate',
  'employmentType',
  'salary',
];

// The API's own messages by field, in screen order. A duplicate email gets the sentence of the design.
export function fieldMessages(error: ApiError): FieldMessage[] {
  const messages: FieldMessage[] = [];

  for (const field of FIELD_ORDER) {
    for (const detail of error.details.filter((item) => item.field === field)) {
      const isDuplicateEmail = error.status === 409 && field === 'email';
      messages.push({
        field,
        message: isDuplicateEmail
          ? 'This email already belongs to another employee.'
          : detail.message,
      });
    }
  }
  return messages;
}
