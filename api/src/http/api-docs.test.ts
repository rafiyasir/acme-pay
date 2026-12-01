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
});

describe('API docs for the reference data', () => {
  it('lists the allowed job titles', async () => {
    const response = await request(buildTestApp()).get('/api/docs.json');
    const { schema } =
      response.body.paths['/api/reference-data'].get.responses['200'].content['application/json'];

    expect(schema.properties.jobTitles.items.properties.name.enum).toHaveLength(8);
  });
});
