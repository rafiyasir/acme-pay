import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../../test/build-test-app.js';
import {
  directoryRow,
  InMemoryEmployeeDirectory,
} from '../../test/in-memory-employee-directory.js';
import { ListEmployees } from '../application/list-employees.js';

function appWith(directory: InMemoryEmployeeDirectory) {
  return buildTestApp({ listEmployees: new ListEmployees(directory) });
}

describe('GET /api/employees', () => {
  it('returns 200 with the items, page 1, page size 10 and the total', async () => {
    const directory = new InMemoryEmployeeDirectory({ rows: [directoryRow()], total: 42 });

    const response = await request(appWith(directory)).get('/api/employees');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ page: 1, pageSize: 10, total: 42 });
    expect(response.body.items).toHaveLength(1);
  });
});
