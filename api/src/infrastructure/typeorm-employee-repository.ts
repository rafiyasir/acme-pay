import { QueryFailedError, type DataSource } from 'typeorm';
import type { EmployeeRepository } from '../application/ports/employee-repository.js';
import type { Employee } from '../domain/employee.js';
import { ConflictError } from '../domain/errors.js';
import { employeeSchema, toRow, toStoredEmployee } from './employee-schema.js';

const UNIQUE_VIOLATION = '23505';

function isDuplicateEmail(error: unknown) {
  if (!(error instanceof QueryFailedError)) return false;
  const { code, constraint } = error.driverError as { code?: string; constraint?: string };
  return code === UNIQUE_VIOLATION && constraint === 'employees_email_key';
}

// Anything other than a taken email is passed on unchanged.
function toDomainError(error: unknown) {
  return isDuplicateEmail(error) ? new ConflictError('email', 'Work email is already used') : error;
}

export class TypeormEmployeeRepository implements EmployeeRepository {
  constructor(private readonly dataSource: DataSource) {}

  async add(employee: Employee) {
    // No "is this email taken?" query first: only the unique constraint is safe
    // when two requests arrive at the same time (E2).
    try {
      const result = await this.dataSource
        .createQueryBuilder()
        .insert()
        .into(employeeSchema)
        .values(toRow(employee))
        .returning('code')
        .execute();
      return { employee, code: result.raw[0].code as string };
    } catch (error) {
      throw toDomainError(error);
    }
  }

  async update(employee: Employee) {
    try {
      const result = await this.dataSource
        .getRepository(employeeSchema)
        .update({ id: employee.id }, toRow(employee));
      return result.affected === 1;
    } catch (error) {
      throw toDomainError(error);
    }
  }

  async delete(id: string) {
    const result = await this.dataSource.getRepository(employeeSchema).delete({ id });
    return result.affected === 1;
  }

  async findById(id: string) {
    const row = await this.dataSource.getRepository(employeeSchema).findOneBy({ id });
    return row ? toStoredEmployee(row) : null;
  }
}
