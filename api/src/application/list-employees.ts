import { netSalary } from '../domain/deductions.js';
import type { Money } from '../domain/money.js';
import type {
  DirectoryRow,
  EmployeeDirectory,
  EmployeeListQuery,
} from './ports/employee-directory.js';

export type ListedEmployee = DirectoryRow & { netSalary: Money };

export class ListEmployees {
  constructor(private readonly directory: EmployeeDirectory) {}

  async execute(query: EmployeeListQuery) {
    const { rows, total } = await this.directory.list(query);
    const items: ListedEmployee[] = rows.map((row) => ({
      ...row,
      netSalary: netSalary(row.employee.salary, row.employee.country),
    }));

    return { items, total, page: query.page, pageSize: query.pageSize };
  }
}
