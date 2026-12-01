import { z } from 'zod';
import { COUNTRIES, COUNTRY_CURRENCY } from '../domain/countries.js';
import {
  DEPARTMENTS,
  EMPLOYMENT_TYPES,
  JOB_TITLES,
  TITLE_DEPARTMENT,
} from '../domain/job-titles.js';

export const referenceDataResponse = z.object({
  countries: z.array(
    z.object({ code: z.enum(COUNTRIES), currency: z.enum(Object.values(COUNTRY_CURRENCY)) }),
  ),
  jobTitles: z.array(z.object({ name: z.enum(JOB_TITLES), department: z.enum(DEPARTMENTS) })),
  departments: z.array(z.enum(DEPARTMENTS)),
  employmentTypes: z.array(z.enum(EMPLOYMENT_TYPES)),
});

// Built once from the domain lookup tables, so the lists cannot differ from what is accepted.
export const referenceData: z.infer<typeof referenceDataResponse> = {
  countries: COUNTRIES.map((code) => ({ code, currency: COUNTRY_CURRENCY[code] })),
  jobTitles: JOB_TITLES.map((name) => ({ name, department: TITLE_DEPARTMENT[name] })),
  departments: DEPARTMENTS,
  employmentTypes: [...EMPLOYMENT_TYPES],
};
