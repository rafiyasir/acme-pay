import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../../test/build-test-app.js';

const validBody = {
  fullName: 'Asha Rao',
  email: 'asha.rao@acme.example',
  jobTitle: 'Software Engineer',
  country: 'IN',
  employmentType: 'full-time',
  hireDate: '2024-03-14',
  salary: 1_840_000,
};

describe('POST /api/employees', () => {
  it('returns 201 with the employee, derived department and currency, and a Location header', async () => {
    const app = buildTestApp();

    const response = await request(app).post('/api/employees').send(validBody);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      ...validBody,
      id: expect.any(String),
      code: 'EMP-00001',
      department: 'Engineering',
      salary: { amount: 1_840_000, currency: 'INR' },
    });
    expect(response.headers.location).toBe(`/api/employees/${response.body.id}`);
  });
});
