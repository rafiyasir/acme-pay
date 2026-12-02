import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../../test/build-test-app.js';

describe('API docs', () => {
  it('lists the three endpoints with their parameters and error responses', async () => {
    const response = await request(buildTestApp()).get('/api/docs.json');
    const { paths } = response.body;
    const parameterNames = (path: string) =>
      paths[path].get.parameters.map((parameter: { name: string }) => parameter.name);

    const filters = ['search', 'country', 'jobTitle', 'department', 'position', 'outliersOnly'];
    expect(parameterNames('/api/employees')).toEqual([
      ...filters,
      'sort',
      'order',
      'page',
      'pageSize',
    ]);
    expect(parameterNames('/api/employees/filter-options')).toEqual(filters);
    expect(Object.keys(paths['/api/employees'].get.responses)).toEqual(['200', '400']);
    expect(Object.keys(paths['/api/employees/filter-options'].get.responses)).toEqual([
      '200',
      '400',
    ]);
    expect(Object.keys(paths['/api/reference-data'].get.responses)).toEqual(['200']);
    // A filter can be repeated, so the docs offer it as a list.
    const country = paths['/api/employees'].get.parameters.find(
      (parameter: { name: string }) => parameter.name === 'country',
    );
    expect(country.schema).toMatchObject({
      type: 'array',
      items: { enum: ['IN', 'US', 'GB', 'DE', 'CA', 'SG'] },
    });
  });

  it('shows the Cache-Control header on the three answers the browser may keep', async () => {
    const response = await request(buildTestApp()).get('/api/docs.json');
    const { paths } = response.body;
    const header = (path: string) => paths[path].get.responses['200'].headers['Cache-Control'];

    expect(header('/api/reference-data').description).toContain('max-age=3600');
    expect(header('/api/pay-bands').description).toContain('max-age=60');
    expect(header('/api/pay-bands/group').description).toContain('max-age=60');
    expect(paths['/api/employees'].get.responses['200'].headers).toBeUndefined();
  });

  it('shows the limits and defaults of the paging parameters', async () => {
    const response = await request(buildTestApp()).get('/api/docs.json');
    const parameters: { name: string; schema: object }[] =
      response.body.paths['/api/employees'].get.parameters;
    const schemaOf = (name: string) => parameters.find((one) => one.name === name)?.schema;

    expect(schemaOf('page')).toMatchObject({ type: 'integer', minimum: 1, default: 1 });
    expect(schemaOf('pageSize')).toEqual({
      type: 'integer',
      minimum: 1,
      maximum: 100,
      default: 10,
    });
  });
});

describe('API docs for the export', () => {
  it('lists the export with its parameters, a CSV response and the error responses', async () => {
    const response = await request(buildTestApp()).get('/api/docs.json');
    const { get } = response.body.paths['/api/employees/export'];

    expect(get.parameters.map((parameter: { name: string }) => parameter.name)).toEqual([
      'search',
      'country',
      'jobTitle',
      'department',
      'position',
      'outliersOnly',
      'sort',
      'order',
    ]);
    expect(Object.keys(get.responses)).toEqual(['200', '400', '500']);
    expect(Object.keys(get.responses['200'].content)).toEqual(['text/csv']);
  });
});

describe('API docs for changing employees', () => {
  it('lists updating and deleting an employee with their responses', async () => {
    const response = await request(buildTestApp()).get('/api/docs.json');
    const { patch, delete: remove } = response.body.paths['/api/employees/{id}'];

    expect(Object.keys(patch.responses)).toEqual(['200', '400', '404', '409']);
    expect(Object.keys(remove.responses)).toEqual(['204', '400', '404']);
    const body = patch.requestBody.content['application/json'].schema;
    expect(Object.keys(body.properties)).toContain('salary');
    expect(body.required ?? []).toEqual([]);
  });

  it('prefills an update with one field, which the API accepts', async () => {
    const app = buildTestApp();
    const docs = await request(app).get('/api/docs.json');
    const { patch } = docs.body.paths['/api/employees/{id}'];
    const { example } = patch.requestBody.content['application/json'];
    const created = await request(app).post('/api/employees').send({
      fullName: 'Ravi Iyer',
      email: 'ravi.iyer@acme.example',
      jobTitle: 'Data Analyst',
      country: 'IN',
      employmentType: 'full-time',
      hireDate: '2024-03-14',
      salary: 1_200_000,
    });

    const updated = await request(app).patch(`/api/employees/${created.body.id}`).send(example);

    // Swagger sends the example as it stands, so it must not replace a whole record.
    expect(example).toEqual({ jobTitle: 'Product Manager' });
    expect(updated.status).toBe(200);
  });
});

describe('API docs for one employee', () => {
  it('shows the net pay and group fields, with a deduction that can be null', async () => {
    const response = await request(buildTestApp()).get('/api/docs.json');
    const { schema } =
      response.body.paths['/api/employees/{id}'].get.responses['200'].content['application/json'];

    expect(Object.keys(schema.properties)).toEqual(
      expect.arrayContaining([
        'netSalary',
        'netMonthlySalary',
        'deduction',
        'groupMedian',
        'vsMedianPercent',
        'payPosition',
        'groupHeadcount',
        'groupMin',
        'groupMax',
      ]),
    );
    // OpenAPI 3.1 writes a nullable object as two types.
    expect(schema.properties.deduction.type).toEqual(['object', 'null']);
  });
});

describe('API docs for the reference data', () => {
  it('lists the allowed job titles', async () => {
    const response = await request(buildTestApp()).get('/api/docs.json');
    const { schema } =
      response.body.paths['/api/reference-data'].get.responses['200'].content['application/json'];

    expect(schema.properties.jobTitles.items.properties.name.enum).toHaveLength(8);
  });
});

describe('API docs for the pay bands', () => {
  it('lists both endpoints with their parameters, nullable fields and error responses', async () => {
    const response = await request(buildTestApp()).get('/api/docs.json');
    const bands = response.body.paths['/api/pay-bands'].get;
    const group = response.body.paths['/api/pay-bands/group'].get;
    const schemaOf = (endpoint: typeof bands) =>
      endpoint.responses['200'].content['application/json'].schema;

    expect(Object.keys(bands.responses)).toEqual(['200', '400']);
    expect(Object.keys(group.responses)).toEqual(['200', '400', '404']);
    expect(bands.parameters ?? []).toEqual([]);
    expect(group.parameters).toMatchObject([
      { name: 'country', required: true },
      { name: 'jobTitle', required: true },
    ]);
    const { properties } = schemaOf(bands).properties.groups.items;
    for (const field of ['p25', 'p75', 'whiskerLow', 'whiskerHigh']) {
      expect(properties[field].type).toEqual(['object', 'null']);
    }
    expect(properties.outlierCount.type).toEqual(['integer', 'null']);
    expect(Object.keys(schemaOf(group).properties)).toContain('outliers');
  });
});
