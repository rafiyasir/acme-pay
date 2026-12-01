import { z } from 'zod';
import { COUNTRY_CURRENCY, type Country } from '../domain/countries.js';
import { DEPARTMENTS, EMPLOYMENT_TYPES, TITLE_DEPARTMENT } from '../domain/job-titles.js';

const countries = Object.keys(COUNTRY_CURRENCY) as Country[];

export const referenceDataResponse = z.object({
  countries: z.array(
    z.object({ code: z.enum(countries), currency: z.enum(Object.values(COUNTRY_CURRENCY)) }),
  ),
  jobTitles: z.array(z.object({ name: z.string(), department: z.enum(DEPARTMENTS) })),
  departments: z.array(z.enum(DEPARTMENTS)),
  employmentTypes: z.array(z.enum(EMPLOYMENT_TYPES)),
});

// Built once from the domain lookup tables, so the lists cannot differ from what is accepted.
export const referenceData: z.infer<typeof referenceDataResponse> = {
  countries: countries.map((code) => ({ code, currency: COUNTRY_CURRENCY[code] })),
  jobTitles: Object.entries(TITLE_DEPARTMENT).map(([name, department]) => ({ name, department })),
  departments: DEPARTMENTS,
  employmentTypes: [...EMPLOYMENT_TYPES],
};
