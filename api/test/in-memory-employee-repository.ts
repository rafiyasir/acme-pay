import type {
  EmployeeRepository,
  StoredEmployee,
} from '../src/application/ports/employee-repository.js';
import type { Employee } from '../src/domain/employee.js';

export class InMemoryEmployeeRepository implements EmployeeRepository {
  private readonly stored: StoredEmployee[] = [];

  async add(employee: Employee) {
    const code = `EMP-${String(this.stored.length + 1).padStart(5, '0')}`;
    const added = { employee, code };
    this.stored.push(added);
    return added;
  }

  async findById(id: string) {
    return this.stored.find(({ employee }) => employee.id === id) ?? null;
  }
}
