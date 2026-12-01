import type { DataSource } from 'typeorm';
import { Employee, type EmployeeInput } from '../src/domain/employee.js';
import { employeeSchema, toRow } from '../src/infrastructure/employee-schema.js';

const validInput: Omit<EmployeeInput, 'email'> = {
  fullName: 'Asha Rao',
  jobTitle: 'Software Engineer',
  country: 'IN',
  employmentType: 'full-time',
  hireDate: '2024-03-14',
  salary: 100_000,
};

let emailNumber = 0;

// One insert for all rows keeps the round trips to the database low. Codes follow the given order.
export async function storeEmployees(dataSource: DataSource, people: Partial<EmployeeInput>[]) {
  const rows = people.map((changes) => {
    emailNumber += 1;
    const input = { ...validInput, email: `person${emailNumber}@acme.example`, ...changes };
    return toRow(Employee.create(input, '2026-11-30'));
  });
  await dataSource.getRepository(employeeSchema).insert(rows);
  return rows.map((row) => row.id);
}

// One person per salary, named after it.
export function group(salaries: number[], changes: Partial<EmployeeInput> = {}) {
  return salaries.map((salary) => ({ fullName: `Paid ${salary}`, salary, ...changes }));
}
