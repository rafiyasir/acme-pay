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
    const employee = found.employee.update(changes, this.clock.today());

    await this.employees.update(employee);
    return { employee, code: found.code };
  }
}
