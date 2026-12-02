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
// What the form sends to create an employee. The department and currency follow from these (E4, S2).
export interface EmployeeBody {
  fullName: string;
  email: string;
  jobTitle: string;
  country: string;
  employmentType: string;
  hireDate: string;
  salary: number;
}

// The response of a save is the plain employee. The screen reads the rest again.
const savedEmployee = z.object({ id: z.string(), fullName: z.string() });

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

// A removed employee, or an id that never was one (the API says 400 for that).
export function isGone(error: unknown) {
  return error instanceof ApiError && [400, 404].includes(error.status);
}

// The error shape of the API. Only the field messages are read.
const errorBody = z.object({
  error: z.object({ details: z.array(z.object({ field: z.string(), message: z.string() })) }),
});

async function send(path: string, init?: RequestInit) {
  const response = await fetch(`${config.apiUrl}${path}`, init);
  if (!response.ok) {
    const body = errorBody.safeParse(await response.json().catch(() => null));
    throw new ApiError(response.status, body.success ? body.data.error.details : []);
  }
  return response;
}

async function getJson(path: string, query = new URLSearchParams()) {
  const queryString = query.size ? `?${query}` : '';
  return (await send(`${path}${queryString}`)).json();
}

function writeJson(method: 'POST' | 'PATCH', path: string, body: unknown) {
  return send(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function fetchEmployees(params: PeopleParams) {
  // The URL of the screen and the API share names and defaults.
  return employeePage.parse(await getJson('/api/employees', writePeopleParams(params)));
}

export async function fetchEmployee(id: string) {
  return employeeDetail.parse(await getJson(`/api/employees/${id}`));
}

export async function createEmployee(body: EmployeeBody) {
  const response = await writeJson('POST', '/api/employees', body);
  return savedEmployee.parse(await response.json());
}

// Only the fields that changed (spec 05).
export async function updateEmployee(id: string, changes: Partial<EmployeeBody>) {
  const response = await writeJson('PATCH', `/api/employees/${id}`, changes);
  return savedEmployee.parse(await response.json());
}

export async function deleteEmployee(id: string) {
  await send(`/api/employees/${id}`, { method: 'DELETE' });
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
