import { z } from 'zod';

export const employeeListQuery = z.object({}).transform(() => ({
  countries: [],
  jobTitles: [],
  departments: [],
  positions: [],
  outliersOnly: false,
  sort: 'name' as const,
  order: 'asc' as const,
  page: 1,
  pageSize: 10,
}));
