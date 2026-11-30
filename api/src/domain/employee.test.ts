import { describe, expect, it } from 'vitest';
import type { Country } from './countries.js';
import { Employee, type EmployeeInput } from './employee.js';
import { ValidationError } from './errors.js';
import type { EmploymentType, JobTitle } from './job-titles.js';

const today = '2026-11-25';

const validInput: EmployeeInput = {
  fullName: 'Asha Verma',
  email: 'asha.verma@acme.com',
  jobTitle: 'Software Engineer',
  country: 'IN',
  employmentType: 'full-time',
  hireDate: '2022-03-14',
  salary: 1_840_000,
};

function createWith(changes: Partial<EmployeeInput> = {}) {
  return Employee.create({ ...validInput, ...changes }, today);
}

describe('Employee.create', () => {
  it('creates an employee with valid input and a generated UUID', () => {
    const employee = createWith();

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
    const first = createWith();
    const second = createWith();

    expect(first.id).not.toBe(second.id);
  });

  it('trims the full name', () => {
    const employee = createWith({ fullName: '  Asha Verma ' });

    expect(employee.fullName).toBe('Asha Verma');
  });

  it('rejects a full name shorter than 2 or longer than 100 characters after trimming', () => {
    expect(() => createWith({ fullName: 'A' })).toThrowError(ValidationError);
    expect(() => createWith({ fullName: '  A  ' })).toThrowError(/2 to 100/);
    expect(() => createWith({ fullName: '   ' })).toThrowError(/2 to 100/);
    expect(() => createWith({ fullName: 'x'.repeat(101) })).toThrowError(/2 to 100/);
  });

  it('accepts a full name of exactly 2 and exactly 100 characters', () => {
    expect(createWith({ fullName: 'Al' }).fullName).toBe('Al');
    expect(createWith({ fullName: 'x'.repeat(100) }).fullName).toHaveLength(100);
  });

  it('rejects a NUL character in the full name', () => {
    expect(() => createWith({ fullName: 'Asha\u0000Verma' })).toThrowError(ValidationError);
    expect(() => createWith({ fullName: 'Asha\u0000Verma' })).toThrowError(/NUL/);
  });

  it('rejects an invalid work email', () => {
    expect(() => createWith({ email: '' })).toThrowError(ValidationError);
    expect(() => createWith({ email: 'asha.verma' })).toThrowError(/email/);
    expect(() => createWith({ email: 'asha@acme' })).toThrowError(/email/);
    expect(() => createWith({ email: 'asha verma@acme.com' })).toThrowError(/email/);
    expect(() => createWith({ email: '@acme.com' })).toThrowError(/email/);
    expect(() => createWith({ email: 'a@b@acme.com' })).toThrowError(/email/);
  });

  it('rejects a NUL character in the email', () => {
    expect(() => createWith({ email: 'asha\u0000@acme.com' })).toThrowError(ValidationError);
    expect(() => createWith({ email: 'asha\u0000@acme.com' })).toThrowError(/NUL/);
  });

  it('accepts an email of 254 characters and rejects a longer one', () => {
    const domain = '@acme.com';
    const longest = 'a'.repeat(254 - domain.length) + domain;

    expect(createWith({ email: longest }).email).toBe(longest);
    expect(() => createWith({ email: `a${longest}` })).toThrowError(/at most 254/);
  });

  it('rejects an email that is longer than 254 characters once lower-cased', () => {
    // The Turkish capital dotted I becomes two characters in lower case.
    const email = `${'İ'.repeat(200)}@acme.com`;

    expect(() => createWith({ email })).toThrowError(/at most 254/);
  });

  it('stores the email in lower case so uniqueness can be case-insensitive', () => {
    const employee = createWith({ email: 'Asha.Verma@ACME.com' });

    expect(employee.email).toBe('asha.verma@acme.com');
  });

  it('rejects a job title outside the 8 allowed', () => {
    expect(() => createWith({ jobTitle: 'Chief Happiness Officer' as JobTitle })).toThrowError(
      ValidationError,
    );
    expect(() => createWith({ jobTitle: 'software engineer' as JobTitle })).toThrowError(
      /job title/i,
    );
    expect(() => createWith({ jobTitle: '' as JobTitle })).toThrowError(/job title/i);
    expect(() => createWith({ jobTitle: 'toString' as JobTitle })).toThrowError(/job title/i);
  });

  it.each([
    ['Engineering Manager', 'Engineering'],
    ['Senior Software Engineer', 'Engineering'],
    ['Software Engineer', 'Engineering'],
    ['QA Engineer', 'Engineering'],
    ['Product Manager', 'Product'],
    ['Data Analyst', 'Data'],
    ['Sales Executive', 'Sales'],
    ['HR Business Partner', 'People'],
  ] as const)('derives the %s department as %s', (jobTitle, department) => {
    const employee = createWith({ jobTitle });

    expect(employee.department).toBe(department);
  });

  it('rejects a country outside the 6 allowed', () => {
    expect(() => createWith({ country: 'FR' as Country })).toThrowError(ValidationError);
    expect(() => createWith({ country: 'in' as Country })).toThrowError(/country/i);
    expect(() => createWith({ country: '' as Country })).toThrowError(/country/i);
    expect(() => createWith({ country: 'toString' as Country })).toThrowError(/country/i);
  });

  it('rejects an employment type outside the 3 allowed', () => {
    expect(() => createWith({ employmentType: 'intern' as EmploymentType })).toThrowError(
      ValidationError,
    );
    expect(() => createWith({ employmentType: 'Full-Time' as EmploymentType })).toThrowError(
      /employment type/i,
    );
    expect(() => createWith({ employmentType: '' as EmploymentType })).toThrowError(
      /employment type/i,
    );
  });

  it('rejects a hire date in the future and accepts today', () => {
    expect(() => createWith({ hireDate: '2026-11-26' })).toThrowError(ValidationError);
    expect(() => createWith({ hireDate: '2027-01-01' })).toThrowError(/future/);
    expect(() => createWith({ hireDate: today })).not.toThrow();
    expect(() => createWith({ hireDate: '2026-11-24' })).not.toThrow();
  });

  it('rejects a malformed hire date such as 2024-02-30', () => {
    expect(() => createWith({ hireDate: '2024-02-30' })).toThrowError(ValidationError);
    expect(() => createWith({ hireDate: '2023-02-29' })).toThrowError(/real date/);
    expect(() => createWith({ hireDate: '2024-13-01' })).toThrowError(/real date/);
    expect(() => createWith({ hireDate: '2024-2-3' })).toThrowError(/real date/);
    expect(() => createWith({ hireDate: '14/03/2022' })).toThrowError(/real date/);
    expect(() => createWith({ hireDate: 'tomorrow' })).toThrowError(/real date/);
    expect(() => createWith({ hireDate: '' })).toThrowError(/real date/);
  });

  it('accepts 29 February in a leap year', () => {
    const employee = createWith({ hireDate: '2024-02-29' });

    expect(employee.hireDate).toBe('2024-02-29');
  });

  it.each([
    ['IN', 'INR'],
    ['US', 'USD'],
    ['GB', 'GBP'],
    ['DE', 'EUR'],
    ['CA', 'CAD'],
    ['SG', 'SGD'],
  ] as const)('pays an employee in %s in %s', (country, currency) => {
    const employee = createWith({ country, salary: 100_000 });

    expect(employee.salary.currency).toBe(currency);
  });
});

describe('Employee.changeCountry', () => {
  it('changes the country together with a new salary in the new currency', () => {
    const employee = createWith();

    const moved = employee.changeCountry('US', 150_000);

    expect(moved.country).toBe('US');
    expect(moved.salary.amount).toBe(150_000);
    expect(moved.salary.currency).toBe('USD');
  });

  it('keeps the id and the other fields, and leaves the original unchanged', () => {
    const employee = createWith();

    const moved = employee.changeCountry('US', 150_000);

    expect(moved.id).toBe(employee.id);
    expect(moved.fullName).toBe(employee.fullName);
    expect(moved.email).toBe(employee.email);
    expect(moved.jobTitle).toBe(employee.jobTitle);
    expect(moved.hireDate).toBe(employee.hireDate);
    expect(employee.country).toBe('IN');
    expect(employee.salary.currency).toBe('INR');
  });

  it('rejects a country change without a new salary', () => {
    const employee = createWith();
    // The type requires a salary, but a JSON body can leave it out.
    const withoutSalary = undefined as unknown as number;

    expect(() => employee.changeCountry('US', withoutSalary)).toThrowError(ValidationError);
    expect(() => employee.changeCountry('US', withoutSalary)).toThrowError(
      /new salary is required/,
    );
  });

  it('rejects a country outside the 6 allowed', () => {
    const employee = createWith();

    expect(() => employee.changeCountry('FR' as Country, 100_000)).toThrowError(ValidationError);
    expect(() => employee.changeCountry('toString' as Country, 100_000)).toThrowError(/country/i);
  });
});

describe('Employee.update', () => {
  it('updates the department when the job title changes', () => {
    const employee = createWith({ jobTitle: 'Software Engineer' });

    const updated = employee.update({ jobTitle: 'Product Manager' }, today);

    expect(updated.jobTitle).toBe('Product Manager');
    expect(updated.department).toBe('Product');
    expect(employee.department).toBe('Engineering');
  });

  it('keeps the id and every field that was not changed', () => {
    const employee = createWith();

    const updated = employee.update({ fullName: 'Asha V. Verma' }, today);

    expect(updated.id).toBe(employee.id);
    expect(updated.fullName).toBe('Asha V. Verma');
    expect(updated.email).toBe(employee.email);
    expect(updated.country).toBe(employee.country);
    expect(updated.salary.amount).toBe(employee.salary.amount);
  });

  it('updates the salary in the same currency', () => {
    const employee = createWith();

    const updated = employee.update({ salary: 2_000_000 }, today);

    expect(updated.salary.amount).toBe(2_000_000);
    expect(updated.salary.currency).toBe('INR');
  });

  it('applies the same rules as create', () => {
    const employee = createWith();

    expect(() => employee.update({ fullName: ' A ' }, today)).toThrowError(/2 to 100/);
    expect(() => employee.update({ email: 'nope' }, today)).toThrowError(/email/);
    expect(() => employee.update({ hireDate: '2030-01-01' }, today)).toThrowError(/future/);
    expect(() => employee.update({ salary: -5 }, today)).toThrowError(/greater than 0/);
    expect(employee.update({ email: 'ASHA@Acme.com' }, today).email).toBe('asha@acme.com');
  });

  it('refuses to change the country, which needs a new salary', () => {
    const employee = createWith();
    // The type has no country, but a JSON body can still send one.
    const changes = { country: 'US' } as object;

    expect(() => employee.update(changes, today)).toThrowError(ValidationError);
    expect(() => employee.update(changes, today)).toThrowError(/new salary/);
  });

  it('ignores fields whose value is undefined', () => {
    const employee = createWith();

    const updated = employee.update({ fullName: undefined, salary: undefined }, today);

    expect(updated.fullName).toBe(employee.fullName);
    expect(updated.salary.amount).toBe(employee.salary.amount);
  });
});

describe('Employee.restore', () => {
  const id = '0b8f6c1e-6a53-4d8e-9a51-3f4d2f0c9b11';

  it('restores a stored employee with the same id and fields, deriving department and currency', () => {
    const employee = Employee.restore(id, validInput);

    expect(employee).toMatchObject({
      id,
      fullName: 'Asha Verma',
      email: 'asha.verma@acme.com',
      jobTitle: 'Software Engineer',
      country: 'IN',
      employmentType: 'full-time',
      hireDate: '2022-03-14',
    });
    expect(employee.department).toBe('Engineering');
    expect(employee.salary).toMatchObject({ amount: 1_840_000, currency: 'INR' });
  });

  it('restores an employee without checking the hire date against today', () => {
    const employee = Employee.restore(id, { ...validInput, hireDate: '2999-01-01' });

    expect(employee.hireDate).toBe('2999-01-01');
  });
});
