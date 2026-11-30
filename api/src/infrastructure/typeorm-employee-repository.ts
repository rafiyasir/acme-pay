import type { DataSource } from 'typeorm';
import type { EmployeeRepository } from '../application/ports/employee-repository.js';
import type { Employee } from '../domain/employee.js';
import { employeeSchema, toRow, toStoredEmployee } from './employee-schema.js';

export class TypeormEmployeeRepository implements EmployeeRepository {
  constructor(private readonly dataSource: DataSource) {}

  async add(employee: Employee) {
    const result = await this.dataSource
      .createQueryBuilder()
      .insert()
      .into(employeeSchema)
      .values(toRow(employee))
      .returning('code')
      .execute();
    return { employee, code: result.raw[0].code as string };
  }

  async findById(id: string) {
    const row = await this.dataSource.getRepository(employeeSchema).findOneBy({ id });
    return row ? toStoredEmployee(row) : null;
  }
}
