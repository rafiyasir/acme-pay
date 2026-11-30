import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp, webOrigin } from '../../test/build-test-app.js';
import type { DatabaseHealth } from '../application/ports/database-health.js';

const brokenDatabase: DatabaseHealth = { isUp: async () => false };

describe('GET /api/health', () => {
  it('returns 200 with db ok when the database responds', async () => {
    const app = buildTestApp();

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', db: 'ok' });
  });

  it('returns 503 with db down when the database check fails', async () => {
    const app = buildTestApp({ databaseHealth: brokenDatabase });

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'degraded', db: 'down' });
  });
});

describe('unknown routes', () => {
  it('returns 404 in the standard error shape', async () => {
    const app = buildTestApp();

    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route not found', details: [] },
    });
  });
});

describe('unexpected errors', () => {
  it('returns 500 INTERNAL_ERROR without a stack trace', async () => {
    const crashingDatabase: DatabaseHealth = {
      isUp: async () => {
        throw new Error('connection pool exploded');
      },
    };
    const app = buildTestApp({ databaseHealth: crashingDatabase });

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong', details: [] },
    });
    expect(JSON.stringify(response.body)).not.toContain('exploded');
  });
});

describe('CORS', () => {
  it('allows the configured web origin and no other', async () => {
    const app = buildTestApp();

    const allowed = await request(app).get('/api/health').set('Origin', webOrigin);
    const other = await request(app).get('/api/health').set('Origin', 'http://evil.example');

    expect(allowed.headers['access-control-allow-origin']).toBe(webOrigin);
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('OpenAPI docs', () => {
  it('lists the health endpoint in the generated document', async () => {
    const app = buildTestApp();

    const response = await request(app).get('/api/docs.json');

    expect(response.status).toBe(200);
    expect(response.body.openapi).toMatch(/^3\./);
    expect(response.body.paths['/api/health'].get).toBeDefined();
  });

  it('describes the salary, hire date and Location header, with an example that works', async () => {
    const app = buildTestApp();
    const docs = await request(app).get('/api/docs.json');

    const create = docs.body.paths['/api/employees'].post;
    const fields = create.requestBody.content['application/json'].schema.properties;
    const example = Object.fromEntries(
      Object.entries<{ example: unknown }>(fields).map(([name, field]) => [name, field.example]),
    );
    const response = await request(app).post('/api/employees').send(example);

    expect(fields.salary.type).toBe('integer');
    expect(fields.hireDate.format).toBe('date');
    expect(create.responses['201'].headers.Location).toBeDefined();
    expect(response.status).toBe(201);
  });

  it('lists both employee endpoints with their error responses', async () => {
    const app = buildTestApp();

    const response = await request(app).get('/api/docs.json');

    const create = response.body.paths['/api/employees'].post;
    const get = response.body.paths['/api/employees/{id}'].get;
    expect(Object.keys(create.responses)).toEqual(['201', '400', '409']);
    expect(Object.keys(get.responses)).toEqual(['200', '400', '404']);
  });
});
