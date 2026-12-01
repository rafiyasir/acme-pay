import type {
  DirectoryRow,
  EmployeeDirectory,
  EmployeeFilters,
  EmployeeListQuery,
  FilterOptionCounts,
} from '../src/application/ports/employee-directory.js';
import { Employee, type EmployeeInput } from '../src/domain/employee.js';

export function directoryRow(changes: Partial<EmployeeInput> = {}): DirectoryRow {
  const employee = Employee.restore('0b8f6c1e-6a53-4d8e-9a51-3f4d2f0c9b11', {
    fullName: 'Asha Rao',
    email: 'asha.rao@acme.example',
    jobTitle: 'Software Engineer',
    country: 'IN',
    employmentType: 'full-time',
    hireDate: '2024-03-14',
    salary: 1_840_000,
    ...changes,
  });

  return {
    employee,
    code: 'EMP-00001',
    groupMedian: 1_750_000,
    vsMedianPercent: 5.1,
    payPosition: 'above',
  };
}

const noCounts: FilterOptionCounts = { countries: [], jobTitles: [], departments: [] };

// Does no filtering: search, filters and statistics are SQL, proven by the integration tests.
// It returns what the test set up and remembers what it was asked.
export class InMemoryEmployeeDirectory implements EmployeeDirectory {
  listQuery?: EmployeeListQuery;
  countFilters?: EmployeeFilters;

  constructor(
    private readonly page: { rows: DirectoryRow[]; total: number } = { rows: [], total: 0 },
    private readonly counts: FilterOptionCounts = noCounts,
  ) {}

  async list(query: EmployeeListQuery) {
    this.listQuery = query;
    return this.page;
  }

  async countByFilterOption(filters: EmployeeFilters) {
    this.countFilters = filters;
    return this.counts;
  }
}
