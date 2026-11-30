import type { DataSource } from 'typeorm';
import { createDataSource } from '../src/infrastructure/data-source.js';

// Integration tests only ever use the test branch.
export async function connectTestDatabase() {
  const dataSource = createDataSource(process.env.TEST_DATABASE_URL!);
  await dataSource.initialize();
  await dataSource.runMigrations();
  return dataSource;
}

// RESTART IDENTITY also restarts the employee code sequence, so codes are the same in every test.
export async function emptyTables(dataSource: DataSource) {
  await dataSource.query('TRUNCATE TABLE employees RESTART IDENTITY');
}
