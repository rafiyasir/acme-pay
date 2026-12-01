import { z } from 'zod';
import type { ListedEmployee } from '../application/list-employees.js';
import { PAY_POSITIONS } from '../domain/pay-position.js';
import { employeeResponse, money, toEmployeeResponse } from './employee-schemas.js';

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
