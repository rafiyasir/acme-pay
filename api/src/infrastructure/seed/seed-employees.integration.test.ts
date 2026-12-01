import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectTestDatabase, emptyTables } from '../../../test/test-database.js';
import { generateEmployees } from './generate-employees.js';
import { seedEmployees } from './seed-employees.js';

const employees = generateEmployees();

let dataSource: DataSource;

beforeAll(async () => {
  dataSource = await connectTestDatabase();
});

beforeEach(async () => {
  await emptyTables(dataSource);
});

afterAll(async () => {
  await dataSource?.destroy();
});

describe('seedEmployees', () => {
  it('stores 10,000 employees in an empty table, coded EMP-00001 to EMP-10000', async () => {
    await seedEmployees(dataSource, employees);

    const [stored] = await dataSource.query(`
      SELECT count(*)::int AS count, count(DISTINCT code)::int AS codes,
        min(code) AS first, max(code) AS last
      FROM employees
    `);
    expect(stored).toEqual({ count: 10_000, codes: 10_000, first: 'EMP-00001', last: 'EMP-10000' });
  });
});
