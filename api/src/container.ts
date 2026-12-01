import type { DataSource } from 'typeorm';
import { CreateEmployee } from './application/create-employee.js';
import { DeleteEmployee } from './application/delete-employee.js';
import { ExportEmployees } from './application/export-employees.js';
import { GetEmployee } from './application/get-employee.js';
import { GetFilterOptions } from './application/get-filter-options.js';
import { GetPayBands } from './application/get-pay-bands.js';
import { GetPayGroup } from './application/get-pay-group.js';
import { ListEmployees } from './application/list-employees.js';
import { UpdateEmployee } from './application/update-employee.js';
import { createApp } from './http/app.js';
import { SystemClock } from './infrastructure/system-clock.js';
import { TypeormDatabaseHealth } from './infrastructure/typeorm-database-health.js';
import { TypeormEmployeeDirectory } from './infrastructure/typeorm-employee-directory.js';
import { TypeormEmployeeRepository } from './infrastructure/typeorm-employee-repository.js';
import { TypeormPayStatistics } from './infrastructure/typeorm-pay-statistics.js';

// The only place that wires dependencies together.
export function buildApp(dataSource: DataSource, webOrigin: string) {
  const databaseHealth = new TypeormDatabaseHealth(dataSource);
  const employees = new TypeormEmployeeRepository(dataSource);
  const clock = new SystemClock();
  const createEmployee = new CreateEmployee(employees, clock);
  const updateEmployee = new UpdateEmployee(employees, clock);
  const deleteEmployee = new DeleteEmployee(employees);

  const directory = new TypeormEmployeeDirectory(dataSource);
  const getEmployee = new GetEmployee(directory);
  const listEmployees = new ListEmployees(directory);
  const getFilterOptions = new GetFilterOptions(directory);
  const exportEmployees = new ExportEmployees(directory);

  const payStatistics = new TypeormPayStatistics(dataSource);
  const getPayBands = new GetPayBands(payStatistics);
  const getPayGroup = new GetPayGroup(payStatistics);

  return createApp({
    databaseHealth,
    webOrigin,
    createEmployee,
    getEmployee,
    listEmployees,
    getFilterOptions,
    exportEmployees,
    updateEmployee,
    deleteEmployee,
    getPayBands,
    getPayGroup,
  });
}
