import { describe, expect, it } from 'vitest';
import {
  directoryRow,
  InMemoryEmployeeDirectory,
} from '../../test/in-memory-employee-directory.js';
import { Money } from '../domain/money.js';
import { ListEmployees } from './list-employees.js';
import type { EmployeeListQuery } from './ports/employee-directory.js';

const query: EmployeeListQuery = {
  countries: [],
  jobTitles: [],
  departments: [],
  positions: [],
  outliersOnly: false,
  sort: 'name',
  order: 'asc',
  page: 1,
  pageSize: 10,
};

describe('ListEmployees', () => {
  it('returns each employee with the net salary of their country', async () => {
    const directory = new InMemoryEmployeeDirectory({
      rows: [
        directoryRow({ country: 'IN', salary: 1_000_000 }),
        directoryRow({ country: 'US', salary: 100_000 }),
        directoryRow({ country: 'DE', salary: 70_000 }),
      ],
      total: 3,
    });

    const result = await new ListEmployees(directory).execute(query);

    expect(result.items.map((item) => item.netSalary)).toEqual([
      Money.of(900_000, 'INR'),
      Money.of(88_000, 'USD'),
      Money.of(70_000, 'EUR'),
    ]);
    expect(result).toMatchObject({ total: 3, page: 1, pageSize: 10 });
  });
});
