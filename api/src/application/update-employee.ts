import type { EmployeeInput } from '../domain/employee.js';
import type { Clock } from './ports/clock.js';
import type { EmployeeRepository } from './ports/employee-repository.js';

export class UpdateEmployee {
  constructor(
    private readonly employees: EmployeeRepository,
    private readonly clock: Clock,
  ) {}

  async execute(id: string, changes: Partial<EmployeeInput>) {
    const found = (await this.employees.findById(id))!;
    const { country, ...otherChanges } = changes;

    let employee = found.employee;
    // Sending the current country is not a change, so it needs no new salary.
    if (country && country !== employee.country) {
      employee = employee.changeCountry(country, otherChanges.salary);
    }
    employee = employee.update(otherChanges, this.clock.today());

    await this.employees.update(employee);
    return { employee, code: found.code };
  }
}
