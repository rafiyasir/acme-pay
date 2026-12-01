import { describe, expect, it } from 'vitest';
import { COUNTRY_CURRENCY, type Country } from '../../domain/countries.js';
import { Employee } from '../../domain/employee.js';
import { TITLE_DEPARTMENT, type JobTitle } from '../../domain/job-titles.js';
import { generateEmployees } from './generate-employees.js';
import { NAMES } from './seed-data.js';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// Generating is deterministic, so most tests can share one run.
const employees = generateEmployees();

const countries = Object.keys(COUNTRY_CURRENCY) as Country[];
const jobTitles = Object.keys(TITLE_DEPARTMENT) as JobTitle[];

// Every country and job title pair, with the salaries of its people from low to high.
const pairs = countries.flatMap((country) =>
  jobTitles.map((jobTitle) => ({
    country,
    jobTitle,
    salaries: employees
      .filter((employee) => employee.country === country && employee.jobTitle === jobTitle)
      .map((employee) => employee.salary.amount)
      .sort((first, second) => first - second),
  })),
);

describe('generateEmployees', () => {
  it('generates exactly 10,000 employees', () => {
    expect(employees).toHaveLength(10_000);
  });

  it('gives identical employees on every run, ids included', () => {
    expect(generateEmployees()).toEqual(employees);
  });

  it('gives every employee a different UUID', () => {
    const ids = employees.map((employee) => employee.id);

    expect(ids.every((id) => UUID_V4.test(id))).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('generates only employees that pass the domain checks on the reference date', () => {
    for (const employee of employees) {
      const input = { ...employee, salary: employee.salary.amount };

      expect(() => Employee.create(input, '2026-11-30')).not.toThrow();
    }
  });

  it('gives every employee a different email, also people with the same name', () => {
    const emails = employees.map((employee) => employee.email.toLowerCase());

    expect(new Set(emails).size).toBe(emails.length);
  });

  it('takes every name from the name lists of the country', () => {
    const strangers = employees.filter(({ fullName, country }) => {
      const [firstName, lastName] = fullName.split(' ');
      const { first, last } = NAMES[country];
      return !first.includes(firstName) || !last.includes(lastName);
    });

    expect(strangers).toEqual([]);
  });

  it('puts at least 5 people in every country and job title pair', () => {
    const tooSmall = pairs.filter((pair) => pair.salaries.length < 5);

    expect(tooSmall).toEqual([]);
  });
});
