import { describe, expect, it } from 'vitest';
import {
  directoryRow,
  InMemoryEmployeeDirectory,
} from '../../test/in-memory-employee-directory.js';
import { Money } from '../domain/money.js';
import { ExportEmployees } from './export-employees.js';
import type { EmployeeExportQuery } from './ports/employee-directory.js';

const query: EmployeeExportQuery = {
  countries: [],
  jobTitles: [],
  departments: [],
  positions: [],
  outliersOnly: false,
  sort: 'name',
  order: 'asc',
};

describe('ExportEmployees', () => {
  it('yields every row of every batch in order, with the net salary of its country', async () => {
    const directory = new InMemoryEmployeeDirectory({
      batches: [
        [
          directoryRow({ country: 'IN', salary: 1_000_000 }),
          directoryRow({ country: 'US', salary: 100_000 }),
        ],
        [directoryRow({ country: 'DE', salary: 70_000 })],
      ],
    });

    const netSalaries = [];
    for await (const batch of new ExportEmployees(directory).execute(query)) {
      netSalaries.push(batch.map((employee) => employee.netSalary));
    }

    expect(netSalaries).toEqual([
      [Money.of(900_000, 'INR'), Money.of(88_000, 'USD')],
      [Money.of(70_000, 'EUR')],
    ]);
    expect(directory.exportQuery).toEqual(query);
  });
});
