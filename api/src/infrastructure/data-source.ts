import { fileURLToPath } from 'node:url';
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { employeeSchema } from './employee-schema.js';

const migrations = fileURLToPath(new URL('./migrations/*.{ts,js}', import.meta.url));

// Schema changes only through migrations, never synchronize.
export function createDataSource(url: string) {
  return new DataSource({
    type: 'postgres',
    url,
    entities: [employeeSchema],
    migrations: [migrations],
    synchronize: false,
    extra: { max: 5 },
  });
}
