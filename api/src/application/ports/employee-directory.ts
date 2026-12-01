import type { Country } from '../../domain/countries.js';
import type { Department, JobTitle } from '../../domain/job-titles.js';
import type { PayPosition } from '../../domain/pay-position.js';
import type { StoredEmployee } from './employee-repository.js';

export const SORT_FIELDS = ['name', 'hireDate', 'salary', 'vsMedian'] as const;
export const SORT_ORDERS = ['asc', 'desc'] as const;

// An empty list means that filter is not used.
export type EmployeeFilters = {
  search?: string;
  countries: Country[];
  jobTitles: JobTitle[];
  departments: Department[];
  positions: PayPosition[];
  outliersOnly: boolean;
};

// Every matching employee in order, without pages (L3).
export type EmployeeExportQuery = EmployeeFilters & {
  sort: (typeof SORT_FIELDS)[number];
  order: (typeof SORT_ORDERS)[number];
};

export type EmployeeListQuery = EmployeeExportQuery & {
  page: number;
  pageSize: number;
};

// An employee with their standing in their group: everyone with the same job title and country.
export type DirectoryRow = StoredEmployee & {
  // Not rounded: an even group can have a median ending in .5.
  groupMedian: number;
  vsMedianPercent: number;
  payPosition: PayPosition;
};

// One employee in detail, with more about their group, the employee included.
export type DirectoryDetail = DirectoryRow & {
  groupHeadcount: number;
  groupMin: number;
  groupMax: number;
};

export type OptionCount<Value> = { value: Value; count: number };

export type FilterOptionCounts = {
  countries: OptionCount<Country>[];
  jobTitles: OptionCount<JobTitle>[];
  departments: OptionCount<Department>[];
};

// Read side of the employee data, with each employee's standing. Writing stays in EmployeeRepository.
export interface EmployeeDirectory {
  findById(id: string): Promise<DirectoryDetail | null>;
  list(query: EmployeeListQuery): Promise<{ rows: DirectoryRow[]; total: number }>;
  // In batches, so the caller never holds every employee at once.
  exportRows(query: EmployeeExportQuery): AsyncIterable<DirectoryRow[]>;
  countByFilterOption(filters: EmployeeFilters): Promise<FilterOptionCounts>;
}
