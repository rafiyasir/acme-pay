import type {
  DirectoryDetail,
  DirectoryRow,
  EmployeeDirectory,
  EmployeeExportQuery,
  EmployeeFilters,
  EmployeeListQuery,
  FilterOptionCounts,
} from '../src/application/ports/employee-directory.js';
import { Employee, type EmployeeInput } from '../src/domain/employee.js';
import { InMemoryEmployeeRepository } from './in-memory-employee-repository.js';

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

type Standing = Omit<DirectoryDetail, 'employee' | 'code'>;

// What a test can set up. Everything left out is empty.
type Setup = {
  rows?: DirectoryRow[];
  total?: number;
  counts?: FilterOptionCounts;
  // What the export reads, one batch after another.
  batches?: DirectoryRow[][];
  // Thrown by the export once the batches have been read.
  exportFailure?: Error;
  // Where findById looks employees up.
  employees?: InMemoryEmployeeRepository;
};

// Does no filtering: search, filters and statistics are SQL, proven by the integration tests.
// It returns what the test set up and remembers what it was asked.
export class InMemoryEmployeeDirectory implements EmployeeDirectory {
  listQuery?: EmployeeListQuery;
  countFilters?: EmployeeFilters;
  exportQuery?: EmployeeExportQuery;
  // What findById says about the group of any employee. A test can replace it.
  standing: Standing = {
    groupMedian: 1_750_000,
    vsMedianPercent: 5.1,
    payPosition: 'above',
    groupHeadcount: 3,
    groupMin: 910_000,
    groupMax: 3_100_000,
  };

  constructor(private readonly setup: Setup = {}) {}

  async findById(id: string) {
    const found = await this.setup.employees?.findById(id);
    return found ? { ...found, ...this.standing } : null;
  }

  async list(query: EmployeeListQuery) {
    this.listQuery = query;
    const { rows = [], total = 0 } = this.setup;
    return { rows, total };
  }

  async *exportRows(query: EmployeeExportQuery) {
    this.exportQuery = query;
    yield* this.setup.batches ?? [];
    if (this.setup.exportFailure) throw this.setup.exportFailure;
  }

  async countByFilterOption(filters: EmployeeFilters) {
    this.countFilters = filters;
    return this.setup.counts ?? noCounts;
  }
}
