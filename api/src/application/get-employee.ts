import { NotFoundError } from '../domain/errors.js';
import type { EmployeeRepository } from './ports/employee-repository.js';

export class GetEmployee {
  constructor(private readonly employees: EmployeeRepository) {}

  async execute(id: string) {
    const found = await this.employees.findById(id);
    if (!found) {
      throw new NotFoundError('Employee not found');
    }
    return found;
  }
}
