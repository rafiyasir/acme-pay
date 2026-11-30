import { describe, expect, it } from 'vitest';
import { Employee } from './employee.js';
import { ValidationError } from './errors.js';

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

  it('rejects a full name shorter than 2 or longer than 100 characters after trimming', () => {
    const create = (fullName: string) => () =>
      Employee.create({ ...validInput(), fullName }, today);

    expect(create('A')).toThrowError(ValidationError);
    expect(create('  A  ')).toThrowError(/2 to 100/);
    expect(create('   ')).toThrowError(/2 to 100/);
    expect(create('x'.repeat(101))).toThrowError(/2 to 100/);
  });

  it('accepts a full name of exactly 2 and exactly 100 characters', () => {
    const create = (fullName: string) => Employee.create({ ...validInput(), fullName }, today);

    expect(create('Al').fullName).toBe('Al');
    expect(create('x'.repeat(100)).fullName).toHaveLength(100);
  });

  it('rejects an invalid work email', () => {
    const create = (email: string) => () => Employee.create({ ...validInput(), email }, today);

    expect(create('')).toThrowError(ValidationError);
    expect(create('asha.verma')).toThrowError(/email/);
    expect(create('asha@acme')).toThrowError(/email/);
    expect(create('asha verma@acme.com')).toThrowError(/email/);
    expect(create('@acme.com')).toThrowError(/email/);
    expect(create('a@b@acme.com')).toThrowError(/email/);
  });

  it('stores the email in lower case so uniqueness can be case-insensitive', () => {
    const employee = Employee.create({ ...validInput(), email: 'Asha.Verma@ACME.com' }, today);

    expect(employee.email).toBe('asha.verma@acme.com');
  });

  it('rejects a job title outside the 8 allowed', () => {
    const create = (jobTitle: string) => () =>
      Employee.create({ ...validInput(), jobTitle: jobTitle as 'Software Engineer' }, today);

    expect(create('Chief Happiness Officer')).toThrowError(ValidationError);
    expect(create('software engineer')).toThrowError(/job title/i);
    expect(create('')).toThrowError(/job title/i);
    expect(create('toString')).toThrowError(/job title/i);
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
    const employee = Employee.create({ ...validInput(), jobTitle }, today);

    expect(employee.department).toBe(department);
  });

  it('rejects a country outside the 6 allowed', () => {
    const create = (country: string) => () =>
      Employee.create({ ...validInput(), country: country as 'IN' }, today);

    expect(create('FR')).toThrowError(ValidationError);
    expect(create('in')).toThrowError(/country/i);
    expect(create('')).toThrowError(/country/i);
    expect(create('toString')).toThrowError(/country/i);
  });

  it('rejects an employment type outside the 3 allowed', () => {
    const create = (employmentType: string) => () =>
      Employee.create({ ...validInput(), employmentType: employmentType as 'full-time' }, today);

    expect(create('intern')).toThrowError(ValidationError);
    expect(create('Full-Time')).toThrowError(/employment type/i);
    expect(create('')).toThrowError(/employment type/i);
  });

  it('rejects a hire date in the future and accepts today', () => {
    const create = (hireDate: string) => () =>
      Employee.create({ ...validInput(), hireDate }, today);

    expect(create('2026-11-26')).toThrowError(ValidationError);
    expect(create('2027-01-01')).toThrowError(/future/);
    expect(create(today)()).toBeDefined();
    expect(create('2026-11-24')()).toBeDefined();
  });

  it('rejects a malformed hire date such as 2024-02-30', () => {
    const create = (hireDate: string) => () =>
      Employee.create({ ...validInput(), hireDate }, today);

    expect(create('2024-02-30')).toThrowError(ValidationError);
    expect(create('2023-02-29')).toThrowError(/real date/);
    expect(create('2024-13-01')).toThrowError(/real date/);
    expect(create('2024-2-3')).toThrowError(/real date/);
    expect(create('14/03/2022')).toThrowError(/real date/);
    expect(create('tomorrow')).toThrowError(/real date/);
    expect(create('')).toThrowError(/real date/);
  });

  it('accepts 29 February in a leap year', () => {
    const employee = Employee.create({ ...validInput(), hireDate: '2024-02-29' }, today);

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
    const employee = Employee.create({ ...validInput(), country, salary: 100_000 }, today);

    expect(employee.salary.currency).toBe(currency);
  });
});

describe('Employee.changeCountry', () => {
  it('changes the country together with a new salary in the new currency', () => {
    const employee = Employee.create(validInput(), today);

    const moved = employee.changeCountry('US', 150_000);

    expect(moved.country).toBe('US');
    expect(moved.salary.amount).toBe(150_000);
    expect(moved.salary.currency).toBe('USD');
  });

  it('keeps the id and the other fields, and leaves the original unchanged', () => {
    const employee = Employee.create(validInput(), today);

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
    const employee = Employee.create(validInput(), today);
    // The type requires a salary, but a JSON body can leave it out.
    const withoutSalary = undefined as unknown as number;

    expect(() => employee.changeCountry('US', withoutSalary)).toThrowError(ValidationError);
    expect(() => employee.changeCountry('US', withoutSalary)).toThrowError(
      /new salary is required/,
    );
  });

  it('rejects a country outside the 6 allowed', () => {
    const employee = Employee.create(validInput(), today);

    expect(() => employee.changeCountry('FR' as 'IN', 100_000)).toThrowError(ValidationError);
    expect(() => employee.changeCountry('toString' as 'IN', 100_000)).toThrowError(/country/i);
  });
});

describe('Employee.update', () => {
  it('updates the department when the job title changes', () => {
    const employee = Employee.create({ ...validInput(), jobTitle: 'Software Engineer' }, today);

    const updated = employee.update({ jobTitle: 'Product Manager' }, today);

    expect(updated.jobTitle).toBe('Product Manager');
    expect(updated.department).toBe('Product');
    expect(employee.department).toBe('Engineering');
  });

  it('keeps the id and every field that was not changed', () => {
    const employee = Employee.create(validInput(), today);

    const updated = employee.update({ fullName: 'Asha V. Verma' }, today);

    expect(updated.id).toBe(employee.id);
    expect(updated.fullName).toBe('Asha V. Verma');
    expect(updated.email).toBe(employee.email);
    expect(updated.country).toBe(employee.country);
    expect(updated.salary.amount).toBe(employee.salary.amount);
  });

  it('updates the salary in the same currency', () => {
    const employee = Employee.create(validInput(), today);

    const updated = employee.update({ salary: 2_000_000 }, today);

    expect(updated.salary.amount).toBe(2_000_000);
    expect(updated.salary.currency).toBe('INR');
  });

  it('applies the same rules as create', () => {
    const employee = Employee.create(validInput(), today);

    expect(() => employee.update({ fullName: ' A ' }, today)).toThrowError(/2 to 100/);
    expect(() => employee.update({ email: 'nope' }, today)).toThrowError(/email/);
    expect(() => employee.update({ hireDate: '2030-01-01' }, today)).toThrowError(/future/);
    expect(() => employee.update({ salary: -5 }, today)).toThrowError(/greater than 0/);
    expect(employee.update({ email: 'ASHA@Acme.com' }, today).email).toBe('asha@acme.com');
  });

  it('refuses to change the country, which needs a new salary', () => {
    const employee = Employee.create(validInput(), today);
    // The type has no country, but a JSON body can still send one.
    const changes = { country: 'US' } as object;

    expect(() => employee.update(changes, today)).toThrowError(ValidationError);
    expect(() => employee.update(changes, today)).toThrowError(/new salary/);
  });

  it('ignores fields whose value is undefined', () => {
    const employee = Employee.create(validInput(), today);

    const updated = employee.update({ fullName: undefined, salary: undefined }, today);

    expect(updated.fullName).toBe(employee.fullName);
    expect(updated.salary.amount).toBe(employee.salary.amount);
  });
});
