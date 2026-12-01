import type { EmployeeInput } from '../domain/employee.js';
import { NotFoundError } from '../domain/errors.js';
import type { Clock } from './ports/clock.js';
import type { EmployeeRepository } from './ports/employee-repository.js';

export class UpdateEmployee {
  constructor(
    private readonly employees: EmployeeRepository,
    private readonly clock: Clock,
  ) {}

  async execute(id: string, changes: Partial<EmployeeInput>) {
    const found = await this.employees.findById(id);
    if (!found) {
      throw new NotFoundError('Employee not found');
    }
    const { country, ...otherChanges } = changes;

    let employee = found.employee;
    // Sending the current country is not a change, so it needs no new salary.
    if (country && country !== employee.country) {
      employee = employee.changeCountry(country, otherChanges.salary);
    }
    employee = employee.update(otherChanges, this.clock.today());

    // No match here means the employee was deleted after it was read.
    const saved = await this.employees.update(employee);
    if (!saved) {
      throw new NotFoundError('Employee not found');
    }
    return { employee, code: found.code };
  }
}
