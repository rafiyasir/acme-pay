import { logger } from '../../logger.js';
import { createDataSource } from '../data-source.js';
import { generateEmployees } from './generate-employees.js';
import { seedEmployees, TableNotEmptyError } from './seed-employees.js';

// Entry point of `pnpm seed:reset`.
const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    'DATABASE_URL is not set. Put it in api/.env.development or set it in the shell.',
  );
}
const force = process.argv.includes('--force');

// Only the host: the URL contains the password.
logger.info(`Seeding the database on ${new URL(url).host}`);
const dataSource = createDataSource(url);
await dataSource.initialize();

try {
  const startedAt = Date.now();
  const employees = generateEmployees();
  await seedEmployees(dataSource, employees, { force });

  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
  logger.info(`Seeded ${employees.length} employees in ${seconds} s`);
} catch (error) {
  if (!(error instanceof TableNotEmptyError)) throw error;

  logger.error(
    `${error.message}. Nothing was changed. To delete them and reseed, run: pnpm seed:reset --force`,
  );
  process.exitCode = 1;
} finally {
  await dataSource.destroy();
}
