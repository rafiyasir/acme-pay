import { z } from 'zod';
import { config } from '../config';
import {
  writeFilterParams,
  writePeopleParams,
  type PeopleFilterParams,
  type PeopleParams,
} from '../lib/people-params';

const money = z.object({ amount: z.number(), currency: z.string() });

// Only the fields the screen reads.
const listedEmployee = z.object({
  id: z.string(),
  code: z.string(),
  fullName: z.string(),
  jobTitle: z.string(),
  department: z.string(),
  country: z.string(),
  salary: money,
  netSalary: money,
  vsMedianPercent: z.number(),
  payPosition: z.enum(['above', 'at', 'below']),
});

// What the card reads on top of a row (spec 06), and the fields the form fills in.
const employeeDetail = listedEmployee.extend({
  email: z.string(),
  employmentType: z.enum(['full-time', 'part-time', 'contractor']),
  hireDate: z.string(),
  groupMedian: money,
  netMonthlySalary: money,
  deduction: z.object({ name: z.string(), percent: z.number(), amount: money }).nullable(),
  groupHeadcount: z.number(),
  groupMin: money,
  groupMax: money,
});

const employeePage = z.object({
  items: z.array(listedEmployee),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
});

export type ListedEmployee = z.infer<typeof listedEmployee>;
export type EmployeeDetail = z.infer<typeof employeeDetail>;
export type EmployeePage = z.infer<typeof employeePage>;

const optionCounts = z.array(z.object({ value: z.string(), count: z.number() }));

const filterOptions = z.object({
  countries: optionCounts,
  jobTitles: optionCounts,
  departments: optionCounts,
});

// A failed answer of the API: the status and the messages by field (the error shape).
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly details: { field: string; message: string }[] = [],
  ) {
    super(`The API answered ${status}`);
  }
}

async function getJson(path: string, query = new URLSearchParams()) {
  const response = await fetch(`${config.apiUrl}${path}?${query}`);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(response.status, body?.error?.details ?? []);
  }
  return response.json();
}

export async function fetchEmployees(params: PeopleParams) {
  // The URL of the screen and the API share names and defaults.
  return employeePage.parse(await getJson('/api/employees', writePeopleParams(params)));
}

export async function fetchEmployee(id: string) {
  return employeeDetail.parse(await getJson(`/api/employees/${id}`));
}

export async function fetchFilterOptions(filters: PeopleFilterParams) {
  const path = '/api/employees/filter-options';
  return filterOptions.parse(await getJson(path, writeFilterParams(filters)));
}

// The same rows in the same order as the list, all of them (L3).
export function exportUrl(params: PeopleParams) {
  const query = writePeopleParams({ ...params, page: 1 });
  return `${config.apiUrl}/api/employees/export?${query}`;
}
