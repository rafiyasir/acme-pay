import { Employee, type EmployeeInput } from '../domain/employee.js';
import type { Clock } from './ports/clock.js';
import type { EmployeeRepository } from './ports/employee-repository.js';

export class CreateEmployee {
  constructor(
    private readonly employees: EmployeeRepository,
    private readonly clock: Clock,
  ) {}

  async execute(input: EmployeeInput) {
    const employee = Employee.create(input, this.clock.today());
    return this.employees.add(employee);
  }
}
