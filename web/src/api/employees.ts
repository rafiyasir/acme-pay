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

const employeePage = z.object({
  items: z.array(listedEmployee),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
});

export type ListedEmployee = z.infer<typeof listedEmployee>;
export type EmployeePage = z.infer<typeof employeePage>;

const optionCounts = z.array(z.object({ value: z.string(), count: z.number() }));

const filterOptions = z.object({
  countries: optionCounts,
  jobTitles: optionCounts,
  departments: optionCounts,
});

async function getJson(path: string, query: URLSearchParams) {
  const response = await fetch(`${config.apiUrl}${path}?${query}`);
  if (!response.ok) {
    throw new Error(`${path} answered ${response.status}`);
  }
  return response.json();
}

export async function fetchEmployees(params: PeopleParams) {
  // The URL of the screen and the API share names and defaults.
  return employeePage.parse(await getJson('/api/employees', writePeopleParams(params)));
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
