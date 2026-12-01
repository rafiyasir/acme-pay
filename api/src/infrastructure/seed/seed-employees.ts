import type { DataSource } from 'typeorm';
import type { Employee } from '../../domain/employee.js';
import { employeeSchema, toRow } from '../employee-schema.js';

const BATCH_SIZE = 1_000;

// The only part of the URL that is safe to print. The error never repeats the URL,
// because it holds the password.
export function databaseHost(url: string) {
  const parsed = URL.canParse(url) ? new URL(url) : null;
  // An @ without a user name means a special character in the password cut the address short.
  if (!parsed?.host || (url.includes('@') && !parsed.username)) {
    throw new Error('DATABASE_URL is not a valid database URL. Encode special characters.');
  }
  return parsed.host;
}

// Seeding deletes every employee, so existing rows need an explicit go-ahead.
export class TableNotEmptyError extends Error {
  constructor(readonly rowCount: number) {
    super(`The employees table already has ${rowCount} rows`);
    this.name = 'TableNotEmptyError';
  }
}

// One transaction: a failure leaves the table as it was.
// Rows are inserted in the given order, so the database hands out the same codes on every run.
export async function seedEmployees(
  dataSource: DataSource,
  employees: Employee[],
  { force = false } = {},
) {
  await dataSource.transaction(async (manager) => {
    // Locked before counting, so no row can appear between the count and the TRUNCATE.
    await manager.query('LOCK TABLE employees IN ACCESS EXCLUSIVE MODE');
    const rowCount = await manager.getRepository(employeeSchema).count();
    if (rowCount > 0 && !force) {
      throw new TableNotEmptyError(rowCount);
    }

    // RESTART IDENTITY restarts the code sequence, so the first code is EMP-00001 again (SD4).
    await manager.query('TRUNCATE TABLE employees RESTART IDENTITY');

    for (let start = 0; start < employees.length; start += BATCH_SIZE) {
      const batch = employees.slice(start, start + BATCH_SIZE);

      await manager
        .createQueryBuilder()
        .insert()
        .into(employeeSchema)
        .values(batch.map(toRow))
        // The seeder has no use for the saved rows, so nothing is read back.
        .updateEntity(false)
        .execute();
    }
  });
}
