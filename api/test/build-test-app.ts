import { CreateEmployee } from '../src/application/create-employee.js';
import { DeleteEmployee } from '../src/application/delete-employee.js';
import { ExportEmployees } from '../src/application/export-employees.js';
import { GetEmployee } from '../src/application/get-employee.js';
import { GetFilterOptions } from '../src/application/get-filter-options.js';
import { GetPayBands } from '../src/application/get-pay-bands.js';
import { GetPayGroup } from '../src/application/get-pay-group.js';
import { ListEmployees } from '../src/application/list-employees.js';
import { UpdateEmployee } from '../src/application/update-employee.js';
import { createApp, type AppDependencies } from '../src/http/app.js';
import { InMemoryEmployeeDirectory } from './in-memory-employee-directory.js';
import { InMemoryEmployeeRepository } from './in-memory-employee-repository.js';
import { InMemoryPayStatistics } from './in-memory-pay-statistics.js';

export const webOrigin = 'http://localhost:5173';

// The real app with an in-memory database and a fixed clock.
export function buildTestApp(overrides: Partial<AppDependencies> = {}) {
  const employees = new InMemoryEmployeeRepository();
  const clock = { today: () => '2026-11-30' };

  return createApp({
    databaseHealth: { isUp: async () => true },
    webOrigin,
    createEmployee: new CreateEmployee(employees, clock),
    getEmployee: new GetEmployee(new InMemoryEmployeeDirectory({ employees })),
    listEmployees: new ListEmployees(new InMemoryEmployeeDirectory()),
    getFilterOptions: new GetFilterOptions(new InMemoryEmployeeDirectory()),
    exportEmployees: new ExportEmployees(new InMemoryEmployeeDirectory()),
    updateEmployee: new UpdateEmployee(employees, clock),
    deleteEmployee: new DeleteEmployee(employees),
    getPayBands: new GetPayBands(new InMemoryPayStatistics()),
    getPayGroup: new GetPayGroup(new InMemoryPayStatistics()),
    ...overrides,
  });
}
