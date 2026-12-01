import { Router } from 'express';
import type { CreateEmployee } from '../application/create-employee.js';
import type { GetEmployee } from '../application/get-employee.js';
import type { ListEmployees } from '../application/list-employees.js';
import { employeeListQuery } from './employee-list-schemas.js';
import { createEmployeeBody, employeeParams, toEmployeeResponse } from './employee-schemas.js';

export interface EmployeeUseCases {
  createEmployee: CreateEmployee;
  getEmployee: GetEmployee;
  listEmployees: ListEmployees;
}

export function employeeRoutes(useCases: EmployeeUseCases) {
  const { createEmployee, getEmployee, listEmployees } = useCases;
  const router = Router();

  router.get('/', async (req, res) => {
    const result = await listEmployees.execute(employeeListQuery.parse(req.query));

    res.json({ ...result, items: result.items.map(toEmployeeResponse) });
  });

  router.post('/', async (req, res) => {
    const created = await createEmployee.execute(createEmployeeBody.parse(req.body));

    res
      .status(201)
      .location(`${req.baseUrl}/${created.employee.id}`)
      .json(toEmployeeResponse(created));
  });

  router.get('/:id', async (req, res) => {
    const { id } = employeeParams.parse(req.params);
    const found = await getEmployee.execute(id);

    res.json(toEmployeeResponse(found));
  });

  return router;
}
