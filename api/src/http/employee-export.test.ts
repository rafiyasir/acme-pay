import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../../test/build-test-app.js';
import { InMemoryEmployeeDirectory } from '../../test/in-memory-employee-directory.js';
import { ExportEmployees } from '../application/export-employees.js';

function appWith(directory: InMemoryEmployeeDirectory) {
  return buildTestApp({ exportEmployees: new ExportEmployees(directory) });
}

describe('GET /api/employees/export', () => {
  it('returns 200 with a CSV file to download, and is not read as an id', async () => {
    const app = appWith(new InMemoryEmployeeDirectory());

    const response = await request(app).get('/api/employees/export');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('text/csv; charset=utf-8');
    expect(response.headers['content-disposition']).toBe('attachment; filename="employees.csv"');
  });
});
