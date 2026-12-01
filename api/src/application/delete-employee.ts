import type { EmployeeRepository } from './ports/employee-repository.js';

export class DeleteEmployee {
  constructor(private readonly employees: EmployeeRepository) {}

  async execute(id: string) {
    await this.employees.delete(id);
  }
}
