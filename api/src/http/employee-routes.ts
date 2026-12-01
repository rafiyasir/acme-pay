import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { Router } from 'express';
import type { CreateEmployee } from '../application/create-employee.js';
import type { DeleteEmployee } from '../application/delete-employee.js';
import type { ExportEmployees } from '../application/export-employees.js';
import type { GetEmployee } from '../application/get-employee.js';
import type { GetFilterOptions } from '../application/get-filter-options.js';
import type { ListEmployees } from '../application/list-employees.js';
import type { UpdateEmployee } from '../application/update-employee.js';
import { csvFile } from './employee-csv.js';
import { toDetailResponse } from './employee-detail-schemas.js';
import {
  employeeExportQuery,
  employeeListQuery,
  filterOptionsQuery,
  toListItem,
  type EmployeeListResponse,
  type FilterOptionsResponse,
} from './employee-list-schemas.js';
import {
  createEmployeeBody,
  employeeParams,
  toEmployeeResponse,
  updateEmployeeBody,
} from './employee-schemas.js';

export interface EmployeeUseCases {
  createEmployee: CreateEmployee;
  getEmployee: GetEmployee;
  listEmployees: ListEmployees;
  getFilterOptions: GetFilterOptions;
  exportEmployees: ExportEmployees;
  updateEmployee: UpdateEmployee;
  deleteEmployee: DeleteEmployee;
}

export function employeeRoutes(useCases: EmployeeUseCases) {
  const { createEmployee, getEmployee, updateEmployee, deleteEmployee } = useCases;
  const { listEmployees, getFilterOptions, exportEmployees } = useCases;
  const router = Router();

  router.get('/', async (req, res) => {
    const result = await listEmployees.execute(employeeListQuery.parse(req.query));

    const body: EmployeeListResponse = { ...result, items: result.items.map(toListItem) };
    res.json(body);
  });

  router.post('/', async (req, res) => {
    const created = await createEmployee.execute(createEmployeeBody.parse(req.body));

    res
      .status(201)
      .location(`${req.baseUrl}/${created.employee.id}`)
      .json(toEmployeeResponse(created));
  });

  // Registered before /:id, which would otherwise read "filter-options" as an id.
  router.get('/filter-options', async (req, res) => {
    const body: FilterOptionsResponse = await getFilterOptions.execute(
      filterOptionsQuery.parse(req.query),
    );
    res.json(body);
  });

  // Also before /:id.
  router.get('/export', async (req, res) => {
    const batches = exportEmployees.execute(employeeExportQuery.parse(req.query));
    const pieces = csvFile(batches);

    // Read before anything is sent, so that a failing database still gets a proper error response.
    const first = await pieces.next();
    try {
      // The client may have left during that first read.
      if (res.destroyed) return;

      res.set({
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="employees.csv"',
      });
      if (!first.done) res.write(first.value);
      // One piece ahead of the client, not the default of 16, which could be the whole file.
      await pipeline(Readable.from(pieces, { highWaterMark: 1 }), res);
    } finally {
      // Stops the reading, which frees the database connection, even if the client has left.
      await pieces.return();
    }
  });

  router.get('/:id', async (req, res) => {
    const { id } = employeeParams.parse(req.params);
    const found = await getEmployee.execute(id);

    res.json(toDetailResponse(found));
  });

  router.patch('/:id', async (req, res) => {
    const { id } = employeeParams.parse(req.params);
    const updated = await updateEmployee.execute(id, updateEmployeeBody.parse(req.body));

    res.json(toEmployeeResponse(updated));
  });

  router.delete('/:id', async (req, res) => {
    const { id } = employeeParams.parse(req.params);
    await deleteEmployee.execute(id);

    res.status(204).end();
  });

  return router;
}
