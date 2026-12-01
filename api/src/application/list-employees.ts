import { netSalary } from '../domain/deductions.js';
import type { Money } from '../domain/money.js';
import type {
  DirectoryRow,
  EmployeeDirectory,
  EmployeeListQuery,
} from './ports/employee-directory.js';

export type ListedEmployee = DirectoryRow & { netSalary: Money };

// Shared with the export, so both show the same net salary.
export function withNetSalary(row: DirectoryRow): ListedEmployee {
  return { ...row, netSalary: netSalary(row.employee.salary, row.employee.country) };
}

export class ListEmployees {
  constructor(private readonly directory: EmployeeDirectory) {}

  async execute(query: EmployeeListQuery) {
    const { rows, total } = await this.directory.list(query);
    const items = rows.map(withNetSalary);

    return { items, total, page: query.page, pageSize: query.pageSize };
  }
}
