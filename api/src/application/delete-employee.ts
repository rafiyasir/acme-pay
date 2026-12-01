import { NotFoundError } from '../domain/errors.js';
import type { EmployeeRepository } from './ports/employee-repository.js';

export class DeleteEmployee {
  constructor(private readonly employees: EmployeeRepository) {}

  async execute(id: string) {
    const deleted = await this.employees.delete(id);
    if (!deleted) {
      throw new NotFoundError('Employee not found');
    }
  }
}
