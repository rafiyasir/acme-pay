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

// Simple on purpose: one @, a dot in the domain, no spaces. Full RFC rules reject too many real addresses.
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

function checkFullName(fullName: string) {
  if (fullName.length < 2 || fullName.length > 100) {
    throw new ValidationError('fullName', 'Full name must be 2 to 100 characters');
  }
}

function checkEmail(email: string) {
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

  // Calendar dates as YYYY-MM-DD sort in date order, so strings compare correctly without time zones.
  if (hireDate > today) {
    throw new ValidationError('hireDate', 'Hire date cannot be in the future');
  }
}

// Checks every rule and returns the cleaned-up fields. Shared by create and update.
function validated(input: EmployeeInput, today: string): EmployeeInput {
  const fullName = input.fullName.trim();

  checkFullName(fullName);
  checkEmail(input.email);
  checkJobTitle(input.jobTitle);
  checkCountry(input.country);
  checkEmploymentType(input.employmentType);
  checkHireDate(input.hireDate, today);

  return { ...input, fullName, email: input.email.toLowerCase() };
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
    const fields = validated(input, today);
    return Employee.fromFields(randomUUID(), fields);
  }

  // Only the fields given are changed. The country has its own method, because it needs a new salary (S5).
  update(changes: Partial<Omit<EmployeeInput, 'country'>>, today: string) {
    // The type has no country, but a JSON body can still send one (S5).
    if ('country' in changes) {
      throw new ValidationError('country', 'Changing the country needs a new salary');
    }

    // An undefined value means "not changed", so it must not overwrite the current one.
    const given = Object.fromEntries(
      Object.entries(changes).filter(([, value]) => value !== undefined),
    );
    const fields = validated({ ...this.toFields(), ...given }, today);
    return Employee.fromFields(this.id, fields);
  }

  // The salary comes with the country because a new currency needs a new amount (S5).
  changeCountry(country: Country, salary: number) {
    if (salary === undefined) {
      throw new ValidationError('salary', 'A new salary is required when the country changes');
    }

    checkCountry(country);
    return Employee.fromFields(this.id, { ...this.toFields(), country, salary });
  }

  private static fromFields(id: string, fields: EmployeeInput) {
    return new Employee(
      id,
      fields.fullName,
      fields.email,
      fields.jobTitle,
      fields.country,
      fields.employmentType,
      fields.hireDate,
      Money.of(fields.salary, COUNTRY_CURRENCY[fields.country]),
    );
  }

  private toFields(): EmployeeInput {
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
