import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectTestDatabase, emptyTables } from '../../test/test-database.js';
import { Employee, type EmployeeInput } from '../domain/employee.js';
import { ConflictError } from '../domain/errors.js';
import { TypeormEmployeeRepository } from './typeorm-employee-repository.js';

const validInput: EmployeeInput = {
  fullName: 'Asha Rao',
  email: 'asha.rao@acme.example',
  jobTitle: 'Software Engineer',
  country: 'IN',
  employmentType: 'full-time',
  hireDate: '2024-03-14',
  salary: 1_840_000,
};

function newEmployee(changes: Partial<EmployeeInput> = {}) {
  return Employee.create({ ...validInput, ...changes }, '2026-11-30');
}

let dataSource: DataSource;
let repository: TypeormEmployeeRepository;

beforeAll(async () => {
  dataSource = await connectTestDatabase();
  repository = new TypeormEmployeeRepository(dataSource);
});

beforeEach(async () => {
  await emptyTables(dataSource);
});

afterAll(async () => {
  await dataSource?.destroy();
});

describe('TypeormEmployeeRepository', () => {
  it('saves an employee and reads back every field unchanged', async () => {
    const employee = newEmployee();

    const added = await repository.add(employee);
    const found = await repository.findById(employee.id);

    expect(found).toEqual({ employee, code: added.code });
    expect(found?.employee.hireDate).toBe('2024-03-14');
  });

  it('gives the first two employees the codes EMP-00001 and EMP-00002', async () => {
    const first = await repository.add(newEmployee());
    const second = await repository.add(newEmployee({ email: 'ravi.iyer@acme.example' }));

    expect([first.code, second.code]).toEqual(['EMP-00001', 'EMP-00002']);
  });

  it('keeps every digit of a code above 99999', async () => {
    await dataSource.query(`SELECT setval('employee_code_seq', 99999)`);

    const added = await repository.add(newEmployee());

    expect(added.code).toBe('EMP-100000');
  });

  it('returns nothing for an unknown id', async () => {
    await repository.add(newEmployee());

    const found = await repository.findById('0b8f6c1e-6a53-4d8e-9a51-3f4d2f0c9b11');

    expect(found).toBeNull();
  });

  it('has the database reject the same email in another letter case', async () => {
    await repository.add(newEmployee());

    // Plain SQL, because the domain would lower-case the email before it got here.
    const inserting = dataSource.query(`
      INSERT INTO employees
        (id, full_name, email, job_title, country, employment_type, hire_date, salary)
      SELECT gen_random_uuid(), full_name, upper(email), job_title, country, employment_type,
        hire_date, salary
      FROM employees
    `);

    await expect(inserting).rejects.toThrow(/employees_email_key/);
  });

  it('reports a duplicate email as a conflict', async () => {
    await repository.add(newEmployee());

    const adding = repository.add(newEmployee({ email: 'ASHA.RAO@acme.example' }));

    await expect(adding).rejects.toThrow(ConflictError);
    await expect(adding).rejects.toMatchObject({ field: 'email' });
  });

  it('saves a change to every editable field, keeping the id and code', async () => {
    const employee = newEmployee();
    const { code } = await repository.add(employee);
    const changed = Employee.restore(employee.id, {
      fullName: 'Asha Iyer',
      email: 'asha.iyer@acme.example',
      jobTitle: 'Product Manager',
      country: 'US',
      employmentType: 'part-time',
      hireDate: '2023-01-31',
      salary: 120_000,
    });

    const saved = await repository.update(changed);

    expect(saved).toBe(true);
    expect(await repository.findById(employee.id)).toEqual({ employee: changed, code });
  });

  it("reports an update to another employee's email as a conflict", async () => {
    await repository.add(newEmployee());
    const ravi = newEmployee({ email: 'ravi.iyer@acme.example' });
    await repository.add(ravi);

    const updating = repository.update(
      ravi.update({ email: 'asha.rao@acme.example' }, '2026-11-30'),
    );

    await expect(updating).rejects.toThrow(ConflictError);
    await expect(updating).rejects.toMatchObject({ field: 'email' });
  });

  it('reports that there was nothing to update for an unknown id', async () => {
    await repository.add(newEmployee());

    const saved = await repository.update(newEmployee({ email: 'ravi.iyer@acme.example' }));

    expect(saved).toBe(false);
  });

  it('deletes only the given employee', async () => {
    const asha = newEmployee();
    const ravi = newEmployee({ email: 'ravi.iyer@acme.example' });
    await repository.add(asha);
    await repository.add(ravi);

    const deleted = await repository.delete(asha.id);

    expect(deleted).toBe(true);
    expect(await repository.findById(asha.id)).toBeNull();
    expect(await repository.findById(ravi.id)).not.toBeNull();
  });

  it('reports that there was nothing to delete for an unknown id', async () => {
    await repository.add(newEmployee());

    const deleted = await repository.delete('0b8f6c1e-6a53-4d8e-9a51-3f4d2f0c9b11');

    expect(deleted).toBe(false);
  });

  it('does not reuse the code of a deleted employee', async () => {
    const asha = newEmployee();
    await repository.add(asha);
    await repository.delete(asha.id);

    const added = await repository.add(newEmployee());

    expect(added.code).toBe('EMP-00002');
  });
});
