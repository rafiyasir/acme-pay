import cors from 'cors';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import type { DatabaseHealth } from '../application/ports/database-health.js';
import { employeeRoutes, type EmployeeUseCases } from './employee-routes.js';
import { cacheFor } from './middleware/cache-control.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFound } from './middleware/not-found.js';
import { payBandRoutes, type PayBandUseCases } from './pay-band-routes.js';
import { buildOpenApiDocument, type HealthDegraded, type HealthOk } from './openapi.js';
import { referenceData } from './reference-data.js';

export interface AppDependencies extends EmployeeUseCases, PayBandUseCases {
  databaseHealth: DatabaseHealth;
  webOrigin: string;
}

export function createApp(dependencies: AppDependencies) {
  const { databaseHealth, webOrigin } = dependencies;
  const app = express();

  // One origin only, never a wildcard.
  app.use(cors({ origin: [webOrigin] }));
  app.use(express.json());

  const openApiDocument = buildOpenApiDocument();
  app.get('/api/docs.json', (_req, res) => {
    res.json(openApiDocument);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.get('/api/health', async (_req, res) => {
    const dbIsUp = await databaseHealth.isUp();
    if (!dbIsUp) {
      const body: HealthDegraded = { status: 'degraded', db: 'down' };
      res.status(503).json(body);
      return;
    }
    const body: HealthOk = { status: 'ok', db: 'ok' };
    res.json(body);
  });

  app.use('/api/employees', employeeRoutes(dependencies));
  app.use('/api/pay-bands', payBandRoutes(dependencies));
  // Fixed lists: an hour, and a day more while the browser checks again in the background.
  app.get('/api/reference-data', cacheFor(3600, 86400), (_req, res) => {
    res.json(referenceData);
  });

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
