import { describe, expect, it } from 'vitest';
import { InMemoryEmployeeRepository } from '../../test/in-memory-employee-repository.js';
import { Employee, type EmployeeInput } from '../domain/employee.js';
import { NotFoundError } from '../domain/errors.js';
import { DeleteEmployee } from './delete-employee.js';

const validInput: EmployeeInput = {
  fullName: 'Asha Rao',
  email: 'asha.rao@acme.example',
  jobTitle: 'Software Engineer',
  country: 'IN',
  employmentType: 'full-time',
  hireDate: '2024-03-14',
  salary: 1_840_000,
};

async function setUp() {
  const repository = new InMemoryEmployeeRepository();
  const asha = await repository.add(Employee.create(validInput, '2026-11-30'));
  const deleteEmployee = new DeleteEmployee(repository);
  return { repository, deleteEmployee, id: asha.employee.id };
}

describe('DeleteEmployee', () => {
  it('removes the employee', async () => {
    const { repository, deleteEmployee, id } = await setUp();

    await deleteEmployee.execute(id);

    expect(await repository.findById(id)).toBeNull();
  });

  it('raises not found for an unknown id', async () => {
    const { deleteEmployee } = await setUp();

    const deleting = deleteEmployee.execute('0b8f6c1e-6a53-4d8e-9a51-3f4d2f0c9b11');

    await expect(deleting).rejects.toThrow(NotFoundError);
  });
});
