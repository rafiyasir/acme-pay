import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../../test/build-test-app.js';
import { InMemoryPayStatistics, payGroupDetail } from '../../test/in-memory-pay-statistics.js';
import { GetPayBands } from '../application/get-pay-bands.js';
import { GetPayGroup } from '../application/get-pay-group.js';

const statistics = new InMemoryPayStatistics({ group: payGroupDetail() });
const app = buildTestApp({
  getPayBands: new GetPayBands(statistics),
  getPayGroup: new GetPayGroup(statistics),
});

const payBandsCaching = 'private, max-age=60, stale-while-revalidate=600';

describe('Cache-Control', () => {
  it('lets the browser keep the reference data for an hour', async () => {
    const response = await request(app).get('/api/reference-data');

    expect(response.headers['cache-control']).toBe(
      'private, max-age=3600, stale-while-revalidate=86400',
    );
  });

  it('lets the browser keep the pay bands and a group for a minute', async () => {
    const bands = await request(app).get('/api/pay-bands');
    const group = await request(app).get(
      '/api/pay-bands/group?country=IN&jobTitle=Software%20Engineer',
    );

    expect(bands.headers['cache-control']).toBe(payBandsCaching);
    expect(group.headers['cache-control']).toBe(payBandsCaching);
  });

  it.each([
    '/api/employees',
    '/api/employees/filter-options',
    '/api/employees/export',
    '/api/employees/00000000-0000-4000-8000-000000000000',
    '/api/employees?page=0',
    '/api/pay-bands?unknown=1',
    '/api/pay-bands/group',
    '/api/nowhere',
  ])('never lets the browser keep %s', async (path) => {
    const response = await request(app).get(path);

    expect(response.headers['cache-control'] ?? '').not.toContain('max-age');
  });

  it('never lets the browser keep the answer to a write', async () => {
    const response = await request(app).post('/api/employees').send({});

    expect(response.headers['cache-control'] ?? '').not.toContain('max-age');
  });

  it('keeps the body and status of the pay band answers as they were', async () => {
    const bands = await request(app).get('/api/pay-bands');
    const group = await request(app).get(
      '/api/pay-bands/group?country=IN&jobTitle=Software%20Engineer',
    );

    expect(bands.status).toBe(200);
    expect(Object.keys(bands.body).sort()).toEqual(['countries', 'groups']);
    expect(group.status).toBe(200);
    expect(group.body).toMatchObject({ country: 'IN', jobTitle: 'Software Engineer' });
  });
});
