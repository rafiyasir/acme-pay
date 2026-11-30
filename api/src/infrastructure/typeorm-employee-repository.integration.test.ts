import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectTestDatabase, emptyTables } from '../../test/test-database.js';
import { Employee, type EmployeeInput } from '../domain/employee.js';
import { TypeormEmployeeRepository } from './typeorm-employee-repository.js';

const validInput: EmployeeInput = {
  fullName: 'Asha Rao',
  email: 'asha.rao@acme.example',
  jobTitle: 'Software Engineer',
  country: 'IN',
  employmentType: 'full-time',
  hireDate: '2024-03-14',
  salary: 1_840_000,
};

function newEmployee(changes: Partial<EmployeeInput> = {}) {
  return Employee.create({ ...validInput, ...changes }, '2026-11-30');
}

let dataSource: DataSource;
let repository: TypeormEmployeeRepository;

beforeAll(async () => {
  dataSource = await connectTestDatabase();
  repository = new TypeormEmployeeRepository(dataSource);
});

beforeEach(async () => {
  await emptyTables(dataSource);
});

afterAll(async () => {
  await dataSource?.destroy();
});

describe('TypeormEmployeeRepository', () => {
  it('saves an employee and reads back every field unchanged', async () => {
    const employee = newEmployee();

    const added = await repository.add(employee);
    const found = await repository.findById(employee.id);

    expect(found).toEqual({ employee, code: added.code });
    expect(found?.employee.hireDate).toBe('2024-03-14');
  });
});
