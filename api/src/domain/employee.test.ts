import { describe, expect, it } from 'vitest';
import { Employee } from './employee.js';

const today = '2026-11-25';

function validInput() {
  return {
    fullName: 'Asha Verma',
    email: 'asha.verma@acme.com',
    jobTitle: 'Software Engineer',
    country: 'IN',
    employmentType: 'full-time',
    hireDate: '2022-03-14',
    salary: 1_840_000,
  } as const;
}

describe('Employee.create', () => {
  it('creates an employee with valid input and a generated UUID', () => {
    const employee = Employee.create(validInput(), today);

    expect(employee.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(employee.fullName).toBe('Asha Verma');
    expect(employee.email).toBe('asha.verma@acme.com');
    expect(employee.jobTitle).toBe('Software Engineer');
    expect(employee.country).toBe('IN');
    expect(employee.employmentType).toBe('full-time');
    expect(employee.hireDate).toBe('2022-03-14');
    expect(employee.salary.amount).toBe(1_840_000);
  });

  it('gives each employee a different id', () => {
    const first = Employee.create(validInput(), today);
    const second = Employee.create(validInput(), today);

    expect(first.id).not.toBe(second.id);
  });

  it('trims the full name', () => {
    const employee = Employee.create({ ...validInput(), fullName: '  Asha Verma ' }, today);

    expect(employee.fullName).toBe('Asha Verma');
  });
});
