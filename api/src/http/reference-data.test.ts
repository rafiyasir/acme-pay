import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../../test/build-test-app.js';

describe('GET /api/reference-data', () => {
  it('returns the countries, job titles, departments and employment types', async () => {
    const response = await request(buildTestApp()).get('/api/reference-data');

    expect(response.status).toBe(200);
    expect(response.body.countries).toHaveLength(6);
    expect(response.body.countries).toContainEqual({ code: 'IN', currency: 'INR' });
    expect(response.body.jobTitles).toHaveLength(8);
    expect(response.body.jobTitles).toContainEqual({
      name: 'Data Analyst',
      department: 'Data',
    });
    expect(response.body.departments).toEqual([
      'Engineering',
      'Product',
      'Data',
      'Sales',
      'People',
    ]);
    expect(response.body.employmentTypes).toEqual(['full-time', 'part-time', 'contractor']);
  });
});
