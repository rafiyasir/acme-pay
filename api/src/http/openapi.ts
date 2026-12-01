import {
  extendZodWithOpenApi,
  OpenApiGeneratorV31,
  OpenAPIRegistry,
} from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import {
  employeeListParams,
  employeeListResponse,
  filterOptionsParams,
  filterOptionsResponse,
} from './employee-list-schemas.js';
import { createEmployeeBody, employeeParams, employeeResponse } from './employee-schemas.js';
import { errorResponse } from './error-body.js';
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
  path: '/api/reference-data',
  summary: 'Get the fixed lists: countries, job titles, departments and employment types',
  responses: { 200: jsonResponse('The lists', referenceDataResponse) },
});

registry.registerPath({
  method: 'get',
  path: '/api/employees/{id}',
  summary: 'Get one employee',
  request: { params: employeeParams },
  responses: {
    200: jsonResponse('The employee', employeeResponse),
    400: jsonResponse('The id is not a UUID', errorResponse),
    404: jsonResponse('No employee with that id', errorResponse),
  },
});

export function buildOpenApiDocument() {
  return new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: '3.1.0',
    info: { title: 'acme-pay API', version: '1.0.0' },
  });
}
