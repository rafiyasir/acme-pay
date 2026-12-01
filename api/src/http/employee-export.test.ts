import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../../test/build-test-app.js';
import {
  directoryRow,
  InMemoryEmployeeDirectory,
} from '../../test/in-memory-employee-directory.js';
import { ExportEmployees } from '../application/export-employees.js';
import { csvHeader } from './employee-csv.js';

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

  it('sends a byte order mark, the header and one row per employee, names intact', async () => {
    const directory = new InMemoryEmployeeDirectory({
      batches: [
        [directoryRow({ fullName: 'Zoë Müller' })],
        [directoryRow({ fullName: 'आशा राव' })],
      ],
    });

    const response = await request(appWith(directory)).get('/api/employees/export');

    const values =
      'asha.rao@acme.example,Software Engineer,Engineering,IN,INR,1840000,1656000,5.1,2024-03-14';
    expect(response.text).toBe(
      `${String.fromCharCode(0xfeff)}${csvHeader}Zoë Müller,${values}\r\nआशा राव,${values}\r\n`,
    );
  });
});
