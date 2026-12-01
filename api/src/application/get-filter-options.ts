import type { EmployeeDirectory, EmployeeFilters } from './ports/employee-directory.js';

export class GetFilterOptions {
  constructor(private readonly directory: EmployeeDirectory) {}

  execute(filters: EmployeeFilters) {
    return this.directory.countByFilterOption(filters);
  }
}
