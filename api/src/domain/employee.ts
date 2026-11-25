import { randomUUID } from 'node:crypto';
import { COUNTRY_CURRENCY, type Country } from './countries.js';
import type { EmploymentType, JobTitle } from './job-titles.js';
import { Money } from './money.js';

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
    return new Employee(
      randomUUID(),
      input.fullName.trim(),
      input.email,
      input.jobTitle,
      input.country,
      input.employmentType,
      input.hireDate,
      Money.of(input.salary, COUNTRY_CURRENCY[input.country]),
    );
  }
}
