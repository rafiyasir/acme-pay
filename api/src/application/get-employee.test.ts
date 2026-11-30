import { describe, expect, it } from 'vitest';
import { InMemoryEmployeeRepository } from '../../test/in-memory-employee-repository.js';
import { Employee } from '../domain/employee.js';
import { NotFoundError } from '../domain/errors.js';
import { GetEmployee } from './get-employee.js';

const asha = Employee.create(
  {
    fullName: 'Asha Rao',
    email: 'asha.rao@acme.example',
    jobTitle: 'Software Engineer',
    country: 'IN',
    employmentType: 'full-time',
    hireDate: '2024-03-14',
    salary: 1_840_000,
  },
  '2026-11-30',
);

function setUp() {
  const repository = new InMemoryEmployeeRepository();
  const getEmployee = new GetEmployee(repository);
  return { repository, getEmployee };
}

describe('GetEmployee', () => {
  it('returns the employee with its code', async () => {
    const { repository, getEmployee } = setUp();
    await repository.add(asha);

    const found = await getEmployee.execute(asha.id);

    expect(found).toEqual({ employee: asha, code: 'EMP-00001' });
  });

  it('raises not found for an unknown id', async () => {
    const { getEmployee } = setUp();

    const getting = getEmployee.execute(asha.id);

    await expect(getting).rejects.toThrow(NotFoundError);
  });
});
