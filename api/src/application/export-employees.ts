import { withNetSalary } from './list-employees.js';
import type { EmployeeDirectory, EmployeeExportQuery } from './ports/employee-directory.js';

export class ExportEmployees {
  constructor(private readonly directory: EmployeeDirectory) {}

  // Passes each batch on as it arrives, so the whole export is never in memory.
  async *execute(query: EmployeeExportQuery) {
    for await (const rows of this.directory.exportRows(query)) {
      yield rows.map(withNetSalary);
    }
  }
}
