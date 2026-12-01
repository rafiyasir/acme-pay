import { describe, expect, it } from 'vitest';
import { InMemoryEmployeeRepository } from '../../test/in-memory-employee-repository.js';
import { Employee, type EmployeeInput } from '../domain/employee.js';
import { ConflictError, NotFoundError } from '../domain/errors.js';
import type { Clock } from './ports/clock.js';
import { UpdateEmployee } from './update-employee.js';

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

async function setUp() {
  const repository = new InMemoryEmployeeRepository();
  const asha = await repository.add(Employee.create(validInput, fixedClock.today()));
  const updateEmployee = new UpdateEmployee(repository, fixedClock);
  return { repository, updateEmployee, asha, id: asha.employee.id };
}

describe('UpdateEmployee', () => {
  it('saves the changed fields, keeps the others and returns the employee with its code', async () => {
    const { repository, updateEmployee, asha, id } = await setUp();

    const updated = await updateEmployee.execute(id, { fullName: 'Asha Iyer', salary: 1_900_000 });

    expect(updated.code).toBe(asha.code);
    expect(updated.employee).toMatchObject({
      id,
      fullName: 'Asha Iyer',
      email: 'asha.rao@acme.example',
      jobTitle: 'Software Engineer',
      salary: { amount: 1_900_000, currency: 'INR' },
    });
    expect(await repository.findById(id)).toEqual(updated);
  });

  it('changes the department with the job title', async () => {
    const { updateEmployee, id } = await setUp();

    const updated = await updateEmployee.execute(id, { jobTitle: 'Product Manager' });

    expect(updated.employee.department).toBe('Product');
  });

  it('saves a new country with its new salary and currency', async () => {
    const { repository, updateEmployee, id } = await setUp();

    await updateEmployee.execute(id, { country: 'US', salary: 120_000 });

    const saved = await repository.findById(id);
    expect(saved?.employee).toMatchObject({
      country: 'US',
      salary: { amount: 120_000, currency: 'USD' },
    });
  });

  it('rejects a new country without a salary and saves nothing', async () => {
    const { repository, updateEmployee, asha, id } = await setUp();

    const updating = updateEmployee.execute(id, { country: 'US', fullName: 'Asha Iyer' });

    await expect(updating).rejects.toMatchObject({ field: 'salary' });
    expect(await repository.findById(id)).toEqual(asha);
  });

  it('accepts the current country without a salary', async () => {
    const { updateEmployee, id } = await setUp();

    const updated = await updateEmployee.execute(id, { country: 'IN', fullName: 'Asha Iyer' });

    expect(updated.employee).toMatchObject({
      fullName: 'Asha Iyer',
      salary: { amount: 1_840_000, currency: 'INR' },
    });
  });

  it('saves a new country together with another field', async () => {
    const { repository, updateEmployee, id } = await setUp();

    await updateEmployee.execute(id, {
      country: 'US',
      salary: 120_000,
      jobTitle: 'Data Analyst',
    });

    const saved = await repository.findById(id);
    expect(saved?.employee).toMatchObject({ country: 'US', jobTitle: 'Data Analyst' });
  });

  it('rejects a hire date after the clock today', async () => {
    const { updateEmployee, id } = await setUp();

    const updating = updateEmployee.execute(id, { hireDate: '2026-12-01' });

    await expect(updating).rejects.toMatchObject({ field: 'hireDate' });
  });

  it("raises a conflict on email for another employee's email in another letter case", async () => {
    const { repository, updateEmployee, id } = await setUp();
    const ravi = { ...validInput, email: 'ravi.iyer@acme.example' };
    await repository.add(Employee.create(ravi, fixedClock.today()));

    const updating = updateEmployee.execute(id, { email: 'Ravi.Iyer@ACME.example' });

    await expect(updating).rejects.toThrow(ConflictError);
    await expect(updating).rejects.toMatchObject({ field: 'email' });
  });

  it('accepts their own email in another letter case', async () => {
    const { updateEmployee, id } = await setUp();

    const updated = await updateEmployee.execute(id, { email: 'Asha.Rao@ACME.example' });

    expect(updated.employee.email).toBe('asha.rao@acme.example');
  });

  it('raises not found for an unknown id', async () => {
    const { updateEmployee } = await setUp();

    const updating = updateEmployee.execute('0b8f6c1e-6a53-4d8e-9a51-3f4d2f0c9b11', {
      fullName: 'Asha Iyer',
    });

    await expect(updating).rejects.toThrow(NotFoundError);
  });

  it('raises not found when the employee is deleted before the change is saved', async () => {
    const { repository, updateEmployee, id } = await setUp();
    // What the repository answers when the row is gone by the time it writes.
    repository.update = async () => false;

    const updating = updateEmployee.execute(id, { fullName: 'Asha Iyer' });

    await expect(updating).rejects.toThrow(NotFoundError);
  });

  it('rejects a new country with a salary above the cap of the new currency', async () => {
    const { repository, updateEmployee, asha, id } = await setUp();

    // Allowed in INR, so only the USD cap can reject it.
    const updating = updateEmployee.execute(id, { country: 'US', salary: 2_000_001 });

    await expect(updating).rejects.toMatchObject({ field: 'salary' });
    expect(await repository.findById(id)).toEqual(asha);
  });
});
