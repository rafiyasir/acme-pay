import { netSalary } from '../domain/deductions.js';
import type { EmployeeDirectory, EmployeeListQuery } from './ports/employee-directory.js';

export class ListEmployees {
  constructor(private readonly directory: EmployeeDirectory) {}

  async execute(query: EmployeeListQuery) {
    const { rows, total } = await this.directory.list(query);
    const items = rows.map((row) => ({
      ...row,
      netSalary: netSalary(row.employee.salary, row.employee.country),
    }));

    return { items, total, page: query.page, pageSize: query.pageSize };
  }
}
