import type { EmployeeRepository } from './ports/employee-repository.js';

export class GetEmployee {
  constructor(private readonly employees: EmployeeRepository) {}

  async execute(id: string) {
    return this.employees.findById(id);
  }
}
