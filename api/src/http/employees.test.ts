import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../../test/build-test-app.js';
import { InMemoryEmployeeDirectory } from '../../test/in-memory-employee-directory.js';
import { InMemoryEmployeeRepository } from '../../test/in-memory-employee-repository.js';
import { CreateEmployee } from '../application/create-employee.js';
import { GetEmployee } from '../application/get-employee.js';

const validBody = {
  fullName: 'Asha Rao',
  email: 'asha.rao@acme.example',
  jobTitle: 'Software Engineer',
  country: 'IN',
  employmentType: 'full-time',
  hireDate: '2024-03-14',
  salary: 1_840_000,
};

const unreadableRequest = {
  error: { code: 'VALIDATION_ERROR', message: 'Request could not be read', details: [] },
};

function fieldsOf(response: request.Response) {
  const details: { field: string }[] = response.body.error.details;
  return details.map((detail) => detail.field).sort();
}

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

  it('returns one detail per field when several are missing or wrongly typed', async () => {
    const app = buildTestApp();

    const response = await request(app)
      .post('/api/employees')
      .send({ fullName: 42, salary: 'lots' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(fieldsOf(response)).toEqual(Object.keys(validBody).sort());
  });

  it.each([
    ['jobTitle', 'Chief Happiness Officer'],
    ['country', 'FR'],
    ['employmentType', 'intern'],
  ])('returns 400 naming %s when the value is outside its list', async (field, value) => {
    const app = buildTestApp();

    const response = await request(app)
      .post('/api/employees')
      .send({ ...validBody, [field]: value });

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual([field]);
  });

  it.each([
    ['department', 'Sales'],
    ['currency', 'USD'],
  ])('returns 400 naming %s when it is sent, because it is derived', async (field, value) => {
    const app = buildTestApp();

    const response = await request(app)
      .post('/api/employees')
      .send({ ...validBody, [field]: value });

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual([field]);
  });

  it('returns 400 naming salary when it is above the cap', async () => {
    const app = buildTestApp();

    const response = await request(app)
      .post('/api/employees')
      .send({ ...validBody, salary: 50_000_001 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(fieldsOf(response)).toEqual(['salary']);
  });

  it('returns 400 VALIDATION_ERROR when the body is not valid JSON', async () => {
    const app = buildTestApp();

    const response = await request(app)
      .post('/api/employees')
      .set('Content-Type', 'application/json')
      .send('{"fullName": ');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'Request body is not valid JSON', details: [] },
    });
  });

  it.each([
    ['too large', 'application/json', JSON.stringify({ fullName: 'x'.repeat(200_000) })],
    ['in an unsupported charset', 'application/json; charset=latin9', JSON.stringify(validBody)],
  ])('returns 400 VALIDATION_ERROR when the body is %s', async (_case, contentType, body) => {
    const app = buildTestApp();

    const response = await request(app)
      .post('/api/employees')
      .set('Content-Type', contentType)
      .send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual(unreadableRequest);
  });

  it('returns 400 VALIDATION_ERROR when the compressed body is corrupt', async () => {
    const app = buildTestApp();

    const response = await request(app)
      .post('/api/employees')
      .set('Content-Type', 'application/json')
      .set('Content-Encoding', 'gzip')
      .send('not gzip');

    expect(response.status).toBe(400);
    expect(response.body).toEqual(unreadableRequest);
  });

  it.each([
    ['missing', 'text/plain', 'hello'],
    ['not an object', 'application/json', '[]'],
  ])('returns 400 naming body when the JSON body is %s', async (_case, contentType, body) => {
    const app = buildTestApp();

    const response = await request(app)
      .post('/api/employees')
      .set('Content-Type', contentType)
      .send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual([
      { field: 'body', message: 'Request body must be a JSON object' },
    ]);
  });

  it('returns 409 CONFLICT naming email when the email is already used', async () => {
    const app = buildTestApp();
    await request(app).post('/api/employees').send(validBody);

    const response = await request(app)
      .post('/api/employees')
      .send({ ...validBody, email: 'ASHA.RAO@acme.example' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
    expect(fieldsOf(response)).toEqual(['email']);
  });
});

describe('GET /api/employees/:id', () => {
  it('returns 200 with the employee', async () => {
    const app = buildTestApp();
    const created = await request(app).post('/api/employees').send(validBody);

    const response = await request(app).get(`/api/employees/${created.body.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject(created.body);
  });

  it('adds the net pay, the deduction and the standing in the group, with currencies', async () => {
    const { app, path } = await appWithAsha();

    const response = await request(app).get(path);

    expect(response.body).toEqual({
      ...validBody,
      id: expect.any(String),
      code: 'EMP-00001',
      department: 'Engineering',
      salary: { amount: 1_840_000, currency: 'INR' },
      netSalary: { amount: 1_656_000, currency: 'INR' },
      netMonthlySalary: { amount: 138_000, currency: 'INR' },
      deduction: { name: 'TDS', percent: 10, amount: { amount: 184_000, currency: 'INR' } },
      groupMedian: { amount: 1_750_000, currency: 'INR' },
      vsMedianPercent: 5.1,
      payPosition: 'above',
      groupHeadcount: 3,
      groupMin: { amount: 910_000, currency: 'INR' },
      groupMax: { amount: 3_100_000, currency: 'INR' },
    });
  });

  it('gives a null deduction and the gross as net in a country without a rule', async () => {
    const { app, path } = await appWithAsha({ country: 'GB', salary: 60_000 });

    const response = await request(app).get(path);

    expect(response.body.deduction).toBeNull();
    expect(response.body.netSalary).toEqual({ amount: 60_000, currency: 'GBP' });
    expect(response.body.netMonthlySalary).toEqual({ amount: 5_000, currency: 'GBP' });
  });

  it('rounds a group median ending in .5 half up', async () => {
    const employees = new InMemoryEmployeeRepository();
    const directory = new InMemoryEmployeeDirectory(undefined, undefined, employees);
    directory.standing = { ...directory.standing, groupMedian: 1_750_000.5 };
    const app = buildTestApp({
      createEmployee: new CreateEmployee(employees, { today: () => '2026-11-30' }),
      getEmployee: new GetEmployee(directory),
    });
    const created = await request(app).post('/api/employees').send(validBody);

    const response = await request(app).get(`/api/employees/${created.body.id}`);

    expect(response.body.groupMedian).toEqual({ amount: 1_750_001, currency: 'INR' });
  });

  it('returns 404 NOT_FOUND for an unknown id', async () => {
    const app = buildTestApp();

    const response = await request(app).get('/api/employees/0b8f6c1e-6a53-4d8e-9a51-3f4d2f0c9b11');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Employee not found', details: [] },
    });
  });

  it('returns 400 VALIDATION_ERROR when the URL is malformed', async () => {
    const app = buildTestApp();

    const response = await request(app).get('/api/employees/%');

    expect(response.status).toBe(400);
    expect(response.body).toEqual(unreadableRequest);
  });

  it('returns 400 naming id when the id is not a UUID', async () => {
    const app = buildTestApp();

    const response = await request(app).get('/api/employees/abc');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(fieldsOf(response)).toEqual(['id']);
  });
});

describe('Responses to creating and updating', () => {
  it('do not have the net pay or group fields of a single employee', async () => {
    const app = buildTestApp();
    const created = await request(app).post('/api/employees').send(validBody);
    const updated = await request(app)
      .patch(`/api/employees/${created.body.id}`)
      .send({ fullName: 'Asha Iyer' });

    const spec02Fields = ['id', 'code', 'department', ...Object.keys(validBody)].sort();
    expect(Object.keys(created.body).sort()).toEqual(spec02Fields);
    expect(Object.keys(updated.body).sort()).toEqual(spec02Fields);
  });
});

// Creates an employee and returns the app together with that employee's path.
async function appWithAsha(changes: Partial<typeof validBody> = {}) {
  const app = buildTestApp();
  const created = await request(app)
    .post('/api/employees')
    .send({ ...validBody, ...changes });
  return { app, path: `/api/employees/${created.body.id}` };
}

describe('PATCH /api/employees/:id', () => {
  it('returns 200 with the updated employee, which a following GET returns too', async () => {
    const { app, path } = await appWithAsha();

    const response = await request(app).patch(path).send({ jobTitle: 'Product Manager' });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      fullName: 'Asha Rao',
      jobTitle: 'Product Manager',
      department: 'Product',
      salary: { amount: 1_840_000, currency: 'INR' },
    });
    const found = await request(app).get(path);
    expect(found.body).toMatchObject(response.body);
  });

  it('returns 400 naming body when no field is sent', async () => {
    const { app, path } = await appWithAsha();

    const response = await request(app).patch(path).send({});

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(['body']);
  });

  it.each([
    ['id', '0b8f6c1e-6a53-4d8e-9a51-3f4d2f0c9b11'],
    ['code', 'EMP-00999'],
    ['department', 'Sales'],
    ['currency', 'USD'],
  ])('returns 400 naming %s when it is sent', async (field, value) => {
    const { app, path } = await appWithAsha();

    const response = await request(app)
      .patch(path)
      .send({ fullName: 'Asha Iyer', [field]: value });

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual([field]);
  });

  it('returns one detail per wrongly typed, null or out of list field', async () => {
    const { app, path } = await appWithAsha();
    const body = {
      fullName: 42,
      email: null,
      jobTitle: 'Chief Happiness Officer',
      country: 'FR',
      employmentType: 'intern',
      hireDate: null,
      salary: 'lots',
    };

    const response = await request(app).patch(path).send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(fieldsOf(response)).toEqual(Object.keys(body).sort());
  });

  it('returns 400 naming salary for a new country without one', async () => {
    const { app, path } = await appWithAsha();

    const response = await request(app).patch(path).send({ country: 'US' });

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(['salary']);
  });

  it("returns 400 naming salary above the cap of the employee's currency", async () => {
    const { app, path } = await appWithAsha({ country: 'US', salary: 120_000 });

    // Far below the INR cap, so only the USD cap can reject it.
    const response = await request(app).patch(path).send({ salary: 2_000_001 });

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(['salary']);
  });

  it("returns 409 naming email for another employee's email", async () => {
    const { app, path } = await appWithAsha();
    await request(app)
      .post('/api/employees')
      .send({ ...validBody, email: 'ravi.iyer@acme.example' });

    const response = await request(app).patch(path).send({ email: 'ravi.iyer@acme.example' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
    expect(fieldsOf(response)).toEqual(['email']);
  });

  it('returns 404 for an unknown id and 400 naming id for one that is not a UUID', async () => {
    const app = buildTestApp();
    const changes = { fullName: 'Asha Iyer' };

    const unknown = await request(app)
      .patch('/api/employees/0b8f6c1e-6a53-4d8e-9a51-3f4d2f0c9b11')
      .send(changes);
    const malformed = await request(app).patch('/api/employees/abc').send(changes);

    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe('NOT_FOUND');
    expect(malformed.status).toBe(400);
    expect(fieldsOf(malformed)).toEqual(['id']);
  });
});

describe('DELETE /api/employees/:id', () => {
  it('returns 204 with no body, after which the employee is not found', async () => {
    const { app, path } = await appWithAsha();

    const response = await request(app).delete(path);

    expect(response.status).toBe(204);
    expect(response.text).toBe('');
    const found = await request(app).get(path);
    expect(found.status).toBe(404);
  });

  it('returns 404 for an unknown id and 400 naming id for one that is not a UUID', async () => {
    const app = buildTestApp();

    const unknown = await request(app).delete(
      '/api/employees/0b8f6c1e-6a53-4d8e-9a51-3f4d2f0c9b11',
    );
    const malformed = await request(app).delete('/api/employees/abc');

    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe('NOT_FOUND');
    expect(malformed.status).toBe(400);
    expect(fieldsOf(malformed)).toEqual(['id']);
  });
});
