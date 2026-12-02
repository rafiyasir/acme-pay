import { describe, expect, it } from 'vitest';
import type { EmployeeDetail } from '@/api/employees';
import { employeeDetail } from '../test/fake-api';
import { changesOf, parseSalary, type EmployeeFormValues } from './employee-form';

const saved = employeeDetail() as EmployeeDetail;

// What the form holds for the saved employee, as it would be typed.
function unchanged(): EmployeeFormValues {
  return {
    fullName: 'Asha Rao',
    email: 'asha.rao@acme.example',
    jobTitle: 'Software Engineer',
    country: 'IN',
    employmentType: 'full-time',
    hireDate: '2024-03-14',
    salary: '18,40,000',
  };
}

describe('changesOf', () => {
  it('is empty when nothing was changed', () => {
    expect(changesOf(unchanged(), saved)).toEqual({});
  });

  it('holds only the fields that differ', () => {
    const values = { ...unchanged(), jobTitle: 'QA Engineer', salary: '19,00,000' };

    expect(changesOf(values, saved)).toEqual({ jobTitle: 'QA Engineer', salary: 1_900_000 });
  });

  it('ignores spaces around the name and the email', () => {
    const values = { ...unchanged(), fullName: ' Asha Rao ', email: ' asha.rao@acme.example ' };

    expect(changesOf(values, saved)).toEqual({});
  });

  it('sends the salary with a new country even when the number is the same (S5)', () => {
    const values = { ...unchanged(), country: 'US', salary: '1840000' };

    expect(changesOf(values, saved)).toEqual({ country: 'US', salary: 1_840_000 });
  });
});

describe('parseSalary', () => {
  it.each([
    ['18,40,000', 1_840_000],
    ['142 000', 142_000],
    ['7', 7],
  ])('reads %s as the whole number %s', (text, amount) => {
    expect(parseSalary(text)).toBe(amount);
  });

  it.each(['', '  ', '1.5', '12k', '-5', 'abc'])('does not read "%s" as a salary (S3)', (text) => {
    expect(parseSalary(text)).toBeNull();
  });
});
