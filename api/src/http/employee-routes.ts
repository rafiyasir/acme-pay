import { Router } from 'express';
import type { CreateEmployee } from '../application/create-employee.js';
import { createEmployeeBody, toEmployeeResponse } from './employee-schemas.js';

export interface EmployeeUseCases {
  createEmployee: CreateEmployee;
}

export function employeeRoutes({ createEmployee }: EmployeeUseCases) {
  const router = Router();

  router.post('/', async (req, res) => {
    const created = await createEmployee.execute(createEmployeeBody.parse(req.body));

    res
      .status(201)
      .location(`${req.baseUrl}/${created.employee.id}`)
      .json(toEmployeeResponse(created));
  });

  return router;
}
