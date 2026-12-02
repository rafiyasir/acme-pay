import { z } from 'zod';
import type { ReferenceData } from '@/api/reference-data';

export const EMPLOYMENT_TYPES = ['full-time', 'part-time', 'contractor'] as const;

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
