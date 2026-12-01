import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../../test/build-test-app.js';
import {
  directoryRow,
  InMemoryEmployeeDirectory,
} from '../../test/in-memory-employee-directory.js';
import { GetFilterOptions } from '../application/get-filter-options.js';
import { ListEmployees } from '../application/list-employees.js';
import type { FilterOptionCounts } from '../application/ports/employee-directory.js';

function appWith(directory: InMemoryEmployeeDirectory) {
  return buildTestApp({ listEmployees: new ListEmployees(directory) });
}

function fieldsOf(response: request.Response) {
  const details: { field: string }[] = response.body.error.details;
  return details.map((detail) => detail.field);
}

describe('GET /api/employees', () => {
  it('returns 200 with the items, page 1, page size 10 and the total', async () => {
    const directory = new InMemoryEmployeeDirectory({ rows: [directoryRow()], total: 42 });

    const response = await request(appWith(directory)).get('/api/employees');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ page: 1, pageSize: 10, total: 42 });
    expect(response.body.items).toHaveLength(1);
  });

  it('gives each item the employee fields, net salary, median, vs median and position', async () => {
    const row = { ...directoryRow(), groupMedian: 1_750_000.5 };
    const directory = new InMemoryEmployeeDirectory({ rows: [row], total: 1 });

    const response = await request(appWith(directory)).get('/api/employees');

    expect(response.body.items).toEqual([
      {
        id: row.employee.id,
        code: 'EMP-00001',
        fullName: 'Asha Rao',
        email: 'asha.rao@acme.example',
        jobTitle: 'Software Engineer',
        department: 'Engineering',
        country: 'IN',
        employmentType: 'full-time',
        hireDate: '2024-03-14',
        salary: { amount: 1_840_000, currency: 'INR' },
        netSalary: { amount: 1_656_000, currency: 'INR' },
        // Rounded half up for the response only.
        groupMedian: { amount: 1_750_001, currency: 'INR' },
        vsMedianPercent: 5.1,
        payPosition: 'above',
      },
    ]);
  });

  it('passes one value or several of each parameter on', async () => {
    const directory = new InMemoryEmployeeDirectory();

    const response = await request(appWith(directory)).get(
      '/api/employees?search=rao&country=IN&jobTitle=QA%20Engineer&jobTitle=Data%20Analyst' +
        '&department=Engineering&department=Data&position=above&position=below' +
        '&outliersOnly=true&sort=salary&order=desc&page=2&pageSize=25',
    );

    expect(response.status).toBe(200);
    expect(directory.listQuery).toEqual({
      search: 'rao',
      countries: ['IN'],
      jobTitles: ['QA Engineer', 'Data Analyst'],
      departments: ['Engineering', 'Data'],
      positions: ['above', 'below'],
      outliersOnly: true,
      sort: 'salary',
      order: 'desc',
      page: 2,
      pageSize: 25,
    });
  });

  it('accepts a page size of 100', async () => {
    const response = await request(buildTestApp()).get('/api/employees?pageSize=100');

    expect(response.status).toBe(200);
    expect(response.body.pageSize).toBe(100);
  });

  it.each(['101', '0', 'ten', ''])('returns 400 naming pageSize for "%s"', async (pageSize) => {
    const response = await request(buildTestApp()).get(`/api/employees?pageSize=${pageSize}`);

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(['pageSize']);
  });

  it.each(['0', '1.5', 'two'])('returns 400 naming page for "%s"', async (page) => {
    const response = await request(buildTestApp()).get(`/api/employees?page=${page}`);

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(['page']);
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
    const response = await request(buildTestApp()).get(`/api/employees?${parameter}=${value}`);

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual([parameter]);
  });

  it('returns 400 naming an unknown parameter', async () => {
    const response = await request(buildTestApp()).get('/api/employees?salaryAbove=5');

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(['salaryAbove']);
  });

  it.each([
    ['longer than 254 characters', 'a'.repeat(255)],
    ['with a NUL character', 'a%00b'],
  ])('returns 400 naming search for a search %s', async (_case, search) => {
    const response = await request(buildTestApp()).get(`/api/employees?search=${search}`);

    expect(response.status).toBe(400);
    expect(fieldsOf(response)).toEqual(['search']);
  });

  it('trims a search, and ignores an empty one', async () => {
    const directory = new InMemoryEmployeeDirectory();
    const app = appWith(directory);

    await request(app).get('/api/employees?search=%20%20rao%20');
    expect(directory.listQuery?.search).toBe('rao');

    await request(app).get('/api/employees?search=%20%20');
    expect(directory.listQuery?.search).toBeUndefined();
  });
});

describe('GET /api/employees error messages', () => {
  it.each([
    ['page=two', 'Page must be a whole number of 1 or more'],
    ['pageSize=ten', 'Page size must be a whole number from 1 to 100'],
    ['pageSize=101', 'Page size must be a whole number from 1 to 100'],
    ['search=a&search=b', 'Search can be given only once'],
  ])('explains %s in plain words', async (query, message) => {
    const response = await request(buildTestApp()).get(`/api/employees?${query}`);

    expect(response.body.error.details).toEqual([{ field: query.split('=')[0], message }]);
  });
});

describe('GET /api/employees/filter-options', () => {
  it('returns 200 with the three count lists, and is not read as an id', async () => {
    const counts: FilterOptionCounts = {
      countries: [{ value: 'IN', count: 4 }],
      jobTitles: [{ value: 'QA Engineer', count: 3 }],
      departments: [{ value: 'Engineering', count: 3 }],
    };
    const directory = new InMemoryEmployeeDirectory(undefined, counts);
    const app = buildTestApp({ getFilterOptions: new GetFilterOptions(directory) });

    const response = await request(app).get('/api/employees/filter-options?country=IN');

    expect(response.status).toBe(200);
    expect(response.body).toEqual(counts);
    expect(directory.countFilters).toMatchObject({ countries: ['IN'], jobTitles: [] });
  });

  it.each(['page', 'sort'])(
    'returns 400 naming %s, which it does not accept',
    async (parameter) => {
      const response = await request(buildTestApp()).get(
        `/api/employees/filter-options?${parameter}=1`,
      );

      expect(response.status).toBe(400);
      expect(fieldsOf(response)).toEqual([parameter]);
    },
  );
});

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
    expect(paths['/api/employees'].get.parameters[1].schema).toMatchObject({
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

describe('API docs for the reference data', () => {
  it('lists the allowed job titles', async () => {
    const response = await request(buildTestApp()).get('/api/docs.json');
    const { schema } =
      response.body.paths['/api/reference-data'].get.responses['200'].content['application/json'];

    expect(schema.properties.jobTitles.items.properties.name.enum).toHaveLength(8);
  });
});
