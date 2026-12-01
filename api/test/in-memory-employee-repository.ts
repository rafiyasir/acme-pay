import type {
  EmployeeRepository,
  StoredEmployee,
} from '../src/application/ports/employee-repository.js';
import type { Employee } from '../src/domain/employee.js';
import { ConflictError } from '../src/domain/errors.js';

export class InMemoryEmployeeRepository implements EmployeeRepository {
  private readonly stored: StoredEmployee[] = [];
  // Counts every employee ever added, so a deleted code is not used again (E8).
  private addedCount = 0;

  async add(employee: Employee) {
    // The domain lower-cases emails, so an exact match is case-insensitive (E2).
    if (this.stored.some((other) => other.employee.email === employee.email)) {
      throw new ConflictError('email', 'Work email is already used');
    }

    this.addedCount += 1;
    const code = `EMP-${String(this.addedCount).padStart(5, '0')}`;
    const added = { employee, code };
    this.stored.push(added);
    return added;
  }

  async update(employee: Employee) {
    const emailTaken = this.stored.some(
      (other) => other.employee.id !== employee.id && other.employee.email === employee.email,
    );
    if (emailTaken) {
      throw new ConflictError('email', 'Work email is already used');
    }

    const index = this.stored.findIndex((other) => other.employee.id === employee.id);
    if (index === -1) return false;

    this.stored[index] = { ...this.stored[index], employee };
    return true;
  }

  async delete(id: string) {
    const index = this.stored.findIndex(({ employee }) => employee.id === id);
    if (index === -1) return false;

    this.stored.splice(index, 1);
    return true;
  }

  async findById(id: string) {
    return this.stored.find(({ employee }) => employee.id === id) ?? null;
  }
}
