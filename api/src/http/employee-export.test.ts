import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { setImmediate } from 'node:timers/promises';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildTestApp } from '../../test/build-test-app.js';
import {
  directoryRow,
  InMemoryEmployeeDirectory,
} from '../../test/in-memory-employee-directory.js';
import { ExportEmployees } from '../application/export-employees.js';
import { logger } from '../logger.js';
import { csvHeader } from './employee-csv.js';

function appWith(directory: InMemoryEmployeeDirectory) {
  return buildTestApp({ exportEmployees: new ExportEmployees(directory) });
}

// A promise that a test, or the fake below, resolves when something has happened.
function signal() {
  let done!: () => void;
  const happened = new Promise<void>((resolve) => (done = resolve));
  return { happened, done };
}

// Keeps sending batches until the reader stops. A test can hold the first batch back.
class EndlessDirectory extends InMemoryEmployeeDirectory {
  readonly started = signal();
  readonly stopped = signal();

  constructor(private readonly firstBatchAllowed = Promise.resolve()) {
    super();
  }

  override async *exportRows() {
    try {
      this.started.done();
      await this.firstBatchAllowed;
      while (true) {
        yield [directoryRow()];
        await setImmediate();
      }
    } finally {
      this.stopped.done();
    }
  }
}

describe('GET /api/employees/export', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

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

  it('passes the search, filters and sort on', async () => {
    const directory = new InMemoryEmployeeDirectory();

    await request(appWith(directory)).get(
      '/api/employees/export?search=%20rao%20&country=IN&jobTitle=QA%20Engineer' +
        '&jobTitle=Data%20Analyst&department=Data&position=above&outliersOnly=true' +
        '&sort=salary&order=desc',
    );

    expect(directory.exportQuery).toEqual({
      search: 'rao',
      countries: ['IN'],
      jobTitles: ['QA Engineer', 'Data Analyst'],
      departments: ['Data'],
      positions: ['above'],
      outliersOnly: true,
      sort: 'salary',
      order: 'desc',
    });
  });

  it('uses the defaults of the list when nothing is asked', async () => {
    const directory = new InMemoryEmployeeDirectory();

    await request(appWith(directory)).get('/api/employees/export');

    expect(directory.exportQuery).toEqual({
      countries: [],
      jobTitles: [],
      departments: [],
      positions: [],
      outliersOnly: false,
      sort: 'name',
      order: 'asc',
    });
  });

  it('sends the header row only when no employee matches', async () => {
    const response = await request(buildTestApp()).get('/api/employees/export?search=nobody');

    expect(response.status).toBe(200);
    expect(response.text).toBe(`${String.fromCharCode(0xfeff)}${csvHeader}`);
  });

  it.each(['page', 'pageSize'])('returns 400 naming %s, which it does not accept', async (name) => {
    const response = await request(buildTestApp()).get(`/api/employees/export?${name}=2`);

    expect(response.status).toBe(400);
    expect(response.body.error.details).toMatchObject([{ field: name }]);
  });

  it.each([
    ['country', 'FR'],
    ['jobTitle', 'Astronaut'],
    ['department', 'Legal'],
    ['position', 'middle'],
    ['outliersOnly', 'yes'],
    ['sort', 'email'],
    ['order', 'up'],
  ])('returns 400 naming %s for a value outside its list', async (parameter, value) => {
    const response = await request(buildTestApp()).get(
      `/api/employees/export?${parameter}=${value}`,
    );

    expect(response.status).toBe(400);
    expect(response.body.error.details).toMatchObject([{ field: parameter }]);
  });

  it('returns 500 in the standard shape when reading fails before the first row', async () => {
    const directory = new InMemoryEmployeeDirectory({ exportFailure: new Error('db is gone') });

    const response = await request(appWith(directory)).get('/api/employees/export');

    expect(response.status).toBe(500);
    expect(response.headers['content-disposition']).toBeUndefined();
    expect(response.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong', details: [] },
    });
  });

  it('cuts the connection and logs the error when reading fails after the first batch', async () => {
    const log = vi.spyOn(logger, 'error');
    const failure = new Error('db is gone');
    const directory = new InMemoryEmployeeDirectory({
      batches: [[directoryRow()]],
      exportFailure: failure,
    });

    const download = request(appWith(directory)).get('/api/employees/export');

    await expect(download).rejects.toThrow();
    await vi.waitFor(() =>
      expect(log).toHaveBeenCalledExactlyOnceWith({ err: failure }, 'unexpected error'),
    );
  });

  it('stops reading, and logs no error, when the client leaves during a download', async () => {
    const log = vi.spyOn(logger, 'error');
    const directory = new EndlessDirectory();
    const server = appWith(directory).listen(0);
    await once(server, 'listening');
    const { port } = server.address() as AddressInfo;
    const client = new AbortController();

    const response = await fetch(`http://localhost:${port}/api/employees/export`, {
      signal: client.signal,
    });
    await response.body!.getReader().read();
    client.abort();

    await directory.stopped.happened;
    // The error handler runs just after the reading has stopped, before this resolves.
    await setImmediate();
    server.close();
    expect(log).not.toHaveBeenCalled();
  });

  it('stops reading, and logs no error, when the client leaves before the first batch', async () => {
    const log = vi.spyOn(logger, 'error');
    const firstBatch = signal();
    const directory = new EndlessDirectory(firstBatch.happened);
    const server = appWith(directory).listen(0);
    await once(server, 'listening');
    const requested = once(server, 'request');
    const { port } = server.address() as AddressInfo;
    const client = new AbortController();

    const download = fetch(`http://localhost:${port}/api/employees/export`, {
      signal: client.signal,
    });
    const [, serverResponse] = await requested;
    const serverSawClientLeave = once(serverResponse, 'close');
    await directory.started.happened;
    client.abort();
    await expect(download).rejects.toThrow();
    await serverSawClientLeave;
    firstBatch.done();

    await directory.stopped.happened;
    await setImmediate();
    server.close();
    expect(log).not.toHaveBeenCalled();
  });
});
