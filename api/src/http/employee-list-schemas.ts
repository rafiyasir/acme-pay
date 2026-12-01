import { z } from 'zod';
import type { ListedEmployee } from '../application/list-employees.js';
import { SORT_FIELDS, SORT_ORDERS } from '../application/ports/employee-directory.js';
import { COUNTRIES } from '../domain/countries.js';
import { DEPARTMENTS, JOB_TITLES } from '../domain/job-titles.js';
import { PAY_POSITIONS } from '../domain/pay-position.js';
import { employeeResponse, money, toEmployeeResponse } from './employee-schemas.js';

// A filter sent once arrives as text and sent several times as a list. Both become a list.
function oneOrMany<Value extends string>(values: readonly Value[]) {
  const value = z.enum(values);

  return (
    z
      .union([value, z.array(value)], { error: `Allowed values: ${values.join(', ')}` })
      .default([])
      .transform((given) => [given].flat())
      // The docs cannot be read from a transform, so this says what the query string takes.
      .meta({ type: 'array', items: { type: 'string', enum: values }, default: undefined })
  );
}

// One message for every way a number can be wrong.
function wholeNumber(message: string, max = Number.MAX_SAFE_INTEGER) {
  return z.coerce.number({ error: message }).int(message).min(1, message).max(max, message);
}

const filterParams = {
  search: z
    // Text sent once is a string, sent twice a list.
    .string({ error: 'Search can be given only once' })
    .trim()
    .max(254)
    // Postgres cannot store or compare this character in text.
    .refine((text) => !text.includes('\u0000'), 'Search cannot contain a NUL character')
    .optional(),
  country: oneOrMany(COUNTRIES),
  jobTitle: oneOrMany(JOB_TITLES),
  department: oneOrMany(DEPARTMENTS),
  position: oneOrMany(PAY_POSITIONS),
  outliersOnly: z
    .enum(['true', 'false'])
    .default('false')
    .transform((text) => text === 'true')
    .meta({ type: 'string', enum: ['true', 'false'], default: 'false' }),
};

// The query string uses singular names, the application uses plural ones for its lists.
function toFilters(params: z.infer<z.ZodObject<typeof filterParams>>) {
  return {
    search: params.search || undefined,
    countries: params.country,
    jobTitles: params.jobTitle,
    departments: params.department,
    positions: params.position,
    outliersOnly: params.outliersOnly,
  };
}

const sortParams = {
  sort: z.enum(SORT_FIELDS).default('name'),
  order: z.enum(SORT_ORDERS).default('asc'),
};

// The list without its pages (L3).
export const employeeExportParams = z.strictObject({ ...filterParams, ...sortParams });

export const employeeExportQuery = employeeExportParams.transform((params) => ({
  ...toFilters(params),
  sort: params.sort,
  order: params.order,
}));

export const employeeListParams = z.strictObject({
  ...filterParams,
  ...sortParams,
  // The docs do not take the limits from a coerced number, so they are repeated for them.
  page: wholeNumber('Page must be a whole number of 1 or more')
    .default(1)
    .meta({ type: 'integer', minimum: 1, default: 1 }),
  pageSize: wholeNumber('Page size must be a whole number from 1 to 100', 100)
    .default(10)
    .meta({ type: 'integer', minimum: 1, maximum: 100, default: 10 }),
});

export const employeeListQuery = employeeListParams.transform((params) => ({
  ...toFilters(params),
  sort: params.sort,
  order: params.order,
  page: params.page,
  pageSize: params.pageSize,
}));

export const filterOptionsParams = z.strictObject(filterParams);
export const filterOptionsQuery = filterOptionsParams.transform(toFilters);

function optionCounts<Value extends string>(values: readonly Value[]) {
  return z.array(z.object({ value: z.enum(values as Value[]), count: z.int() }));
}

export const filterOptionsResponse = z.object({
  countries: optionCounts(COUNTRIES),
  jobTitles: optionCounts(JOB_TITLES),
  departments: optionCounts(DEPARTMENTS),
});

export type FilterOptionsResponse = z.infer<typeof filterOptionsResponse>;

export const employeeListItem = employeeResponse.extend({
  netSalary: money,
  groupMedian: money,
  vsMedianPercent: z.number(),
  payPosition: z.enum(PAY_POSITIONS),
});

export const employeeListResponse = z.object({
  items: z.array(employeeListItem),
  page: z.int(),
  pageSize: z.int(),
  total: z.int(),
});

// The route and the docs share this type, so they cannot drift apart.
export type EmployeeListResponse = z.infer<typeof employeeListResponse>;

export function toListItem(listed: ListedEmployee): z.infer<typeof employeeListItem> {
  const { currency } = listed.employee.salary;

  return {
    ...toEmployeeResponse(listed),
    netSalary: { amount: listed.netSalary.amount, currency },
    // A group with an even number of people can have a median ending in .5.
    groupMedian: { amount: Math.round(listed.groupMedian), currency },
    vsMedianPercent: listed.vsMedianPercent,
    payPosition: listed.payPosition,
  };
}
