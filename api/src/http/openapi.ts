import {
  extendZodWithOpenApi,
  OpenApiGeneratorV31,
  OpenAPIRegistry,
} from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import { employeeDetailResponse } from './employee-detail-schemas.js';
import {
  employeeExportParams,
  employeeListParams,
  employeeListResponse,
  filterOptionsParams,
  filterOptionsResponse,
} from './employee-list-schemas.js';
import {
  createEmployeeBody,
  employeeParams,
  employeeResponse,
  updateEmployeeBody,
} from './employee-schemas.js';
import { errorResponse } from './error-body.js';
import { payBandsResponse, payGroupDetailResponse, payGroupQuery } from './pay-band-schemas.js';
import { referenceDataResponse } from './reference-data.js';

extendZodWithOpenApi(z);

const healthOk = z.object({ status: z.literal('ok'), db: z.literal('ok') });
const healthDegraded = z.object({ status: z.literal('degraded'), db: z.literal('down') });

// The route and the docs share these types, so a change to one fails to compile until the other follows.
export type HealthOk = z.infer<typeof healthOk>;
export type HealthDegraded = z.infer<typeof healthDegraded>;

const registry = new OpenAPIRegistry();

registry.registerPath({
  method: 'get',
  path: '/api/health',
  summary: 'Check that the API and the database are up',
  responses: {
    200: {
      description: 'API and database are up',
      content: { 'application/json': { schema: healthOk } },
    },
    503: {
      description: 'The database check failed',
      content: { 'application/json': { schema: healthDegraded } },
    },
  },
});

function jsonResponse(description: string, schema: z.ZodType) {
  return { description, content: { 'application/json': { schema } } };
}

// Answers the browser may keep for a while (see `cacheFor`).
function cachedResponse(description: string, schema: z.ZodType, keep: string) {
  return {
    ...jsonResponse(description, schema),
    headers: { 'Cache-Control': { description: keep, schema: { type: 'string' as const } } },
  };
}

registry.registerPath({
  method: 'post',
  path: '/api/employees',
  summary: 'Create an employee',
  request: {
    body: { required: true, content: { 'application/json': { schema: createEmployeeBody } } },
  },
  responses: {
    201: {
      ...jsonResponse('The created employee', employeeResponse),
      headers: z.object({
        Location: z.string().meta({ description: 'Path of the new employee' }),
      }),
    },
    400: jsonResponse('A field is missing or invalid', errorResponse),
    409: jsonResponse('The work email is already used', errorResponse),
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/employees',
  summary: 'List employees with search, filters, sorting and pages',
  request: { query: employeeListParams },
  responses: {
    200: jsonResponse('One page of employees and the total matched', employeeListResponse),
    400: jsonResponse('A parameter is unknown or invalid', errorResponse),
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/employees/filter-options',
  summary: 'Count employees per filter option',
  description: 'Each list applies every filter except its own.',
  request: { query: filterOptionsParams },
  responses: {
    200: jsonResponse('Headcount per country, job title and department', filterOptionsResponse),
    400: jsonResponse('A parameter is unknown or invalid', errorResponse),
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/employees/export',
  summary: 'Download the matching employees as a CSV file',
  description:
    'The same search, filters and sorting as the list, without pages. If reading fails part way, ' +
    'the connection is cut, so the download fails.',
  request: { query: employeeExportParams },
  responses: {
    200: {
      description: 'One row per employee under a header row, as the file employees.csv',
      content: { 'text/csv': { schema: z.string() } },
    },
    400: jsonResponse('A parameter is unknown or invalid', errorResponse),
    500: jsonResponse('Reading failed before anything was sent', errorResponse),
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/reference-data',
  summary: 'Get the fixed lists: countries, job titles, departments and employment types',
  responses: {
    200: cachedResponse(
      'The lists',
      referenceDataResponse,
      'private, max-age=3600, stale-while-revalidate=86400',
    ),
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/employees/{id}',
  summary: 'Get one employee, with net pay and their standing among peers',
  description:
    'Peers share the job title and country. The headcount, median, min and max include the employee. ' +
    'The deduction is null in a country without a deduction rule.',
  request: { params: employeeParams },
  responses: {
    200: jsonResponse('The employee', employeeDetailResponse),
    400: jsonResponse('The id is not a UUID', errorResponse),
    404: jsonResponse('No employee with that id', errorResponse),
  },
});

registry.registerPath({
  method: 'patch',
  path: '/api/employees/{id}',
  summary: 'Update an employee',
  description:
    'Send only the fields to change, at least one. A new country needs a new salary in its currency.',
  request: {
    params: employeeParams,
    body: {
      required: true,
      content: {
        'application/json': {
          schema: updateEmployeeBody,
          // Without this, Swagger prefills every field and "Execute" would overwrite them all.
          example: { jobTitle: 'Product Manager' },
        },
      },
    },
  },
  responses: {
    200: jsonResponse('The updated employee', employeeResponse),
    400: jsonResponse('The id or a field is invalid, or no field was sent', errorResponse),
    404: jsonResponse('No employee with that id', errorResponse),
    409: jsonResponse('The work email is already used', errorResponse),
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/employees/{id}',
  summary: 'Delete an employee',
  description: 'The employee is removed for good.',
  request: { params: employeeParams },
  responses: {
    204: { description: 'The employee was deleted' },
    400: jsonResponse('The id is not a UUID', errorResponse),
    404: jsonResponse('No employee with that id', errorResponse),
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/pay-bands',
  summary: 'Get pay statistics per country and per job title in each country',
  description:
    'Amounts are in the currency of the country. Countries and groups without employees are left out. ' +
    'A group of fewer than 5 people has no band, whiskers or outlier count.',
  responses: {
    200: cachedResponse(
      'Figures per country and per group',
      payBandsResponse,
      'private, max-age=60, stale-while-revalidate=600',
    ),
    400: jsonResponse('A parameter was sent, and none is accepted', errorResponse),
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/pay-bands/group',
  summary: 'Get one job title in one country, with its outliers',
  description: 'Outliers are listed from the highest salary to the lowest, all on one page.',
  request: { query: payGroupQuery },
  responses: {
    200: cachedResponse(
      'The group and its outliers',
      payGroupDetailResponse,
      'private, max-age=60, stale-while-revalidate=600',
    ),
    400: jsonResponse('A parameter is missing, unknown or invalid', errorResponse),
    404: jsonResponse('No employee in that group', errorResponse),
  },
});

export function buildOpenApiDocument() {
  return new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: '3.1.0',
    info: { title: 'acme-pay API', version: '1.0.0' },
  });
}
