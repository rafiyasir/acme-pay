import { describe, expect, it } from 'vitest';
import { InMemoryEmployeeRepository } from '../../test/in-memory-employee-repository.js';
import type { EmployeeInput } from '../domain/employee.js';
import { ConflictError } from '../domain/errors.js';
import { CreateEmployee } from './create-employee.js';
import type { Clock } from './ports/clock.js';

const fixedClock: Clock = { today: () => '2026-11-30' };

const validInput: EmployeeInput = {
  fullName: 'Asha Rao',
  email: 'asha.rao@acme.example',
  jobTitle: 'Software Engineer',
  country: 'IN',
  employmentType: 'full-time',
  hireDate: '2024-03-14',
  salary: 1_840_000,
};

function setUp() {
  const repository = new InMemoryEmployeeRepository();
  const createEmployee = new CreateEmployee(repository, fixedClock);
  return { repository, createEmployee };
}

describe('CreateEmployee', () => {
  it('saves the employee and returns it with its code', async () => {
    const { repository, createEmployee } = setUp();

    const created = await createEmployee.execute(validInput);

    expect(created.code).toBe('EMP-00001');
    expect(created.employee.fullName).toBe('Asha Rao');
    expect(await repository.findById(created.employee.id)).toEqual(created);
  });

  it('rejects a hire date after the clock today', async () => {
    const { createEmployee } = setUp();

    const creating = createEmployee.execute({ ...validInput, hireDate: '2026-12-01' });

    await expect(creating).rejects.toThrow(/future/);
  });

  it('raises a conflict on email when the email is already used in another letter case', async () => {
    const { createEmployee } = setUp();
    await createEmployee.execute(validInput);

    const creating = createEmployee.execute({ ...validInput, email: 'Asha.Rao@ACME.example' });

    await expect(creating).rejects.toThrow(ConflictError);
    await expect(creating).rejects.toMatchObject({ field: 'email' });
  });
});
