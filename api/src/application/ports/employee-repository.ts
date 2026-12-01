import type { Employee } from '../../domain/employee.js';

// The code comes from storage (E8), so it travels next to the employee instead of inside the domain.
export type StoredEmployee = {
  employee: Employee;
  code: string;
};

export interface EmployeeRepository {
  add(employee: Employee): Promise<StoredEmployee>;
  findById(id: string): Promise<StoredEmployee | null>;
  // update and delete return false when no employee has that id.
  update(employee: Employee): Promise<boolean>;
  delete(id: string): Promise<boolean>;
}
