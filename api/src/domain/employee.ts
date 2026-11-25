import { randomUUID } from 'node:crypto';
import { COUNTRY_CURRENCY, type Country } from './countries.js';
import { ValidationError } from './errors.js';
import type { EmploymentType, JobTitle } from './job-titles.js';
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

  static create(input: EmployeeInput, _today: string) {
    const fullName = input.fullName.trim();
    if (fullName.length < 2 || fullName.length > 100) {
      throw new ValidationError('fullName', 'Full name must be 2 to 100 characters');
    }

    if (!EMAIL_PATTERN.test(input.email)) {
      throw new ValidationError('email', 'Work email is not a valid email address');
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
