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

export type EmployeeInput = {
  fullName: string;
  email: string;
  jobTitle: JobTitle;
  country: Country;
  employmentType: EmploymentType;
  hireDate: string;
  salary: number;
};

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
    const fullName = input.fullName.trim();
    if (fullName.length < 2 || fullName.length > 100) {
      throw new ValidationError('fullName', 'Full name must be 2 to 100 characters');
    }

    if (!EMAIL_PATTERN.test(input.email)) {
      throw new ValidationError('email', 'Work email is not a valid email address');
    }

    // hasOwn, not `in`: inherited keys such as "toString" must not pass as job titles.
    if (!Object.hasOwn(TITLE_DEPARTMENT, input.jobTitle)) {
      throw new ValidationError('jobTitle', 'Job title is not one of the allowed titles');
    }

    if (!Object.hasOwn(COUNTRY_CURRENCY, input.country)) {
      throw new ValidationError('country', 'Country is not one of the supported countries');
    }

    if (!EMPLOYMENT_TYPES.includes(input.employmentType)) {
      throw new ValidationError(
        'employmentType',
        'Employment type is not one of the allowed types',
      );
    }

    // Calendar dates as YYYY-MM-DD sort in date order, so strings compare correctly without time zones.
    if (input.hireDate > today) {
      throw new ValidationError('hireDate', 'Hire date cannot be in the future');
    }

    return new Employee(
      randomUUID(),
      fullName,
      input.email.toLowerCase(),
      input.jobTitle,
      input.country,
      input.employmentType,
      input.hireDate,
      Money.of(input.salary, COUNTRY_CURRENCY[input.country]),
    );
  }
}
