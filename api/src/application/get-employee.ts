import { grossToNet } from '../domain/deductions.js';
import { NotFoundError } from '../domain/errors.js';
import type { Money } from '../domain/money.js';
import type { DirectoryDetail, EmployeeDirectory } from './ports/employee-directory.js';

export type EmployeeDetail = DirectoryDetail &
  Omit<ReturnType<typeof grossToNet>, 'netAnnual'> & { netSalary: Money };

export class GetEmployee {
  constructor(private readonly directory: EmployeeDirectory) {}

  async execute(id: string): Promise<EmployeeDetail> {
    const found = await this.directory.findById(id);
    if (!found) {
      throw new NotFoundError('Employee not found');
    }
    const { netAnnual, ...deduction } = grossToNet(found.employee.salary, found.employee.country);

    // Called netSalary here as it is in the list.
    return { ...found, ...deduction, netSalary: netAnnual };
  }
}
