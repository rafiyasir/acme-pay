import { randomUUID } from 'node:crypto';
import { COUNTRY_CURRENCY, type Country } from './countries.js';
import { ValidationError } from './errors.js';
import {
  EMPLOYMENT_TYPES,
  TITLE_DEPARTMENT,
  type EmploymentType,
  type JobTitle,
} from './job-titles.js';
import { Money } from './money.js';

// Simple on purpose: one @, a dot in the domain, no spaces.
// Full RFC validation is complex, and this app does not need it.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Builds the date and reads it back: 2024-02-30 rolls over to 1 March, so it no longer matches.
function isRealDate(text: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [year, month, day] = text.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toISOString().slice(0, 10) === text;
}

export type EmployeeInput = {
  fullName: string;
  email: string;
  jobTitle: JobTitle;
  country: Country;
  employmentType: EmploymentType;
  hireDate: string;
  salary: number;
};

// Postgres cannot store this character in text.
function hasNulCharacter(text: string) {
  return text.includes('\u0000');
}

function checkFullName(fullName: string) {
  if (fullName.length < 2 || fullName.length > 100) {
    throw new ValidationError('fullName', 'Full name must be 2 to 100 characters');
  }

  if (hasNulCharacter(fullName)) {
    throw new ValidationError('fullName', 'Full name cannot contain a NUL character');
  }
}

function checkEmail(email: string) {
  // The usual limit for an address. Far longer text would not fit in the unique index.
  if (email.length > 254) {
    throw new ValidationError('email', 'Work email must be at most 254 characters');
  }

  if (hasNulCharacter(email)) {
    throw new ValidationError('email', 'Work email cannot contain a NUL character');
  }

  if (!EMAIL_PATTERN.test(email)) {
    throw new ValidationError('email', 'Work email is not a valid email address');
  }
}

function checkJobTitle(jobTitle: JobTitle) {
  // hasOwn, not `in`: inherited keys such as "toString" must not pass as job titles.
  if (!Object.hasOwn(TITLE_DEPARTMENT, jobTitle)) {
    throw new ValidationError('jobTitle', 'Job title is not one of the allowed titles');
  }
}

function checkCountry(country: Country) {
  if (!Object.hasOwn(COUNTRY_CURRENCY, country)) {
    throw new ValidationError('country', 'Country is not one of the supported countries');
  }
}

function checkEmploymentType(employmentType: EmploymentType) {
  if (!EMPLOYMENT_TYPES.includes(employmentType)) {
    throw new ValidationError('employmentType', 'Employment type is not one of the allowed types');
  }
}

function checkHireDate(hireDate: string, today: string) {
  if (!isRealDate(hireDate)) {
    throw new ValidationError('hireDate', 'Hire date must be a real date like 2024-03-14');
  }

  // YYYY-MM-DD strings sort in date order, so comparing them needs no time zones.
  if (hireDate > today) {
    throw new ValidationError('hireDate', 'Hire date cannot be in the future');
  }
}

function cleanAndValidate(input: EmployeeInput, today: string): EmployeeInput {
  const fullName = input.fullName.trim();

  // Lower-casing can lengthen some text, so the email is checked in the form that is stored.
  const email = input.email.toLowerCase();

  checkFullName(fullName);
  checkEmail(email);
  checkJobTitle(input.jobTitle);
  checkCountry(input.country);
  checkEmploymentType(input.employmentType);
  checkHireDate(input.hireDate, today);

  return { ...input, fullName, email };
}

export class Employee {
  private constructor(
    readonly id: string,
    readonly fullName: string,
    readonly email: string,
    readonly jobTitle: JobTitle,
    readonly country: Country,
    readonly employmentType: EmploymentType,
    readonly hireDate: string,
    readonly salary: Money,
  ) {}

  // Computed, not stored, so a title and its department can never disagree (E4).
  get department() {
    return TITLE_DEPARTMENT[this.jobTitle];
  }

  static create(input: EmployeeInput, today: string) {
    const cleaned = cleanAndValidate(input, today);
    return Employee.fromInput(randomUUID(), cleaned);
  }

  // A stored employee was validated when it was created, so only Money checks the salary again.
  // In particular, the hire date is not compared with today.
  static restore(id: string, input: EmployeeInput) {
    return Employee.fromInput(id, input);
  }

  update(changes: Partial<Omit<EmployeeInput, 'country'>>, today: string) {
    // The type has no country, but a JSON body can still send one (S5).
    if ('country' in changes) {
      throw new ValidationError('country', 'Changing the country needs a new salary');
    }

    // An undefined value means "not changed", so it must not overwrite the current one.
    const given = Object.fromEntries(
      Object.entries(changes).filter(([, value]) => value !== undefined),
    );
    const cleaned = cleanAndValidate({ ...this.toInput(), ...given }, today);
    return Employee.fromInput(this.id, cleaned);
  }

  // The salary comes with the country because a new currency needs a new amount (S5).
  changeCountry(country: Country, salary?: number) {
    if (salary === undefined) {
      throw new ValidationError('salary', 'A new salary is required when the country changes');
    }

    checkCountry(country);
    return Employee.fromInput(this.id, { ...this.toInput(), country, salary });
  }

  private static fromInput(id: string, input: EmployeeInput) {
    return new Employee(
      id,
      input.fullName,
      input.email,
      input.jobTitle,
      input.country,
      input.employmentType,
      input.hireDate,
      Money.of(input.salary, COUNTRY_CURRENCY[input.country]),
    );
  }

  private toInput(): EmployeeInput {
    return {
      fullName: this.fullName,
      email: this.email,
      jobTitle: this.jobTitle,
      country: this.country,
      employmentType: this.employmentType,
      hireDate: this.hireDate,
      salary: this.salary.amount,
    };
  }
}
