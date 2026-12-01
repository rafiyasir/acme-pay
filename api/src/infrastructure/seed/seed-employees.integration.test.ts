import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectTestDatabase, emptyTables } from '../../../test/test-database.js';
import { TypeormEmployeeRepository } from '../typeorm-employee-repository.js';
import { generateEmployees } from './generate-employees.js';
import { seedEmployees, TableNotEmptyError } from './seed-employees.js';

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

function storedRows() {
  return dataSource.query('SELECT code, id, email, salary FROM employees ORDER BY code');
}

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

  it('stores employees that read back equal to the generated ones', async () => {
    const some = employees.slice(0, 3);

    await seedEmployees(dataSource, some);

    const repository = new TypeormEmployeeRepository(dataSource);
    for (const employee of some) {
      const found = await repository.findById(employee.id);
      expect(found?.employee).toEqual(employee);
    }
  });

  it('refuses to replace existing rows without force, and leaves them unchanged', async () => {
    await seedEmployees(dataSource, employees.slice(0, 3));
    const before = await storedRows();

    const seeding = seedEmployees(dataSource, employees.slice(3, 5));

    await expect(seeding).rejects.toThrow(TableNotEmptyError);
    await expect(seeding).rejects.toMatchObject({ rowCount: 3 });
    expect(await storedRows()).toEqual(before);
  });

  it('replaces existing rows with force, and starts the codes again', async () => {
    await seedEmployees(dataSource, employees.slice(0, 3));
    const replacements = employees.slice(3, 5);

    await seedEmployees(dataSource, replacements, { force: true });

    expect(await storedRows()).toMatchObject([
      { code: 'EMP-00001', id: replacements[0].id },
      { code: 'EMP-00002', id: replacements[1].id },
    ]);
  });

  it('stores the same code, id, email and salary on every run', async () => {
    await seedEmployees(dataSource, generateEmployees());
    const firstRun = await storedRows();

    await seedEmployees(dataSource, generateEmployees(), { force: true });

    expect(await storedRows()).toEqual(firstRun);
  });

  it('keeps the earlier rows when a later batch fails', async () => {
    await seedEmployees(dataSource, employees.slice(0, 3));
    const before = await storedRows();
    // The repeated employee sits in the second batch, after 1,000 rows were inserted.
    const withRepeat = [...employees.slice(0, 1_500), employees[0]];

    const seeding = seedEmployees(dataSource, withRepeat, { force: true });

    await expect(seeding).rejects.toThrow(/duplicate key/);
    expect(await storedRows()).toEqual(before);
  });
});
