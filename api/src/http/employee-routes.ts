import { Router } from 'express';
import type { CreateEmployee } from '../application/create-employee.js';
import type { GetEmployee } from '../application/get-employee.js';
import { createEmployeeBody, employeeParams, toEmployeeResponse } from './employee-schemas.js';

export interface EmployeeUseCases {
  createEmployee: CreateEmployee;
  getEmployee: GetEmployee;
}

export function employeeRoutes({ createEmployee, getEmployee }: EmployeeUseCases) {
  const router = Router();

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
