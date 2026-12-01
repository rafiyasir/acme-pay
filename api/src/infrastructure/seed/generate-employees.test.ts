import { describe, expect, it } from 'vitest';
import { COUNTRY_CURRENCY, type Country } from '../../domain/countries.js';
import { Employee } from '../../domain/employee.js';
import { TITLE_DEPARTMENT, type JobTitle } from '../../domain/job-titles.js';
import { generateEmployees } from './generate-employees.js';
import { BASE_SALARY, NAMES } from './seed-data.js';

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

// The same interpolation as percentile_cont in Postgres.
function percentile(sorted: number[], fraction: number) {
  const position = (sorted.length - 1) * fraction;
  const lower = sorted[Math.floor(position)];
  const upper = sorted[Math.ceil(position)];
  return lower + (upper - lower) * (position - Math.floor(position));
}

describe('generateEmployees', () => {
  it('generates exactly 10,000 employees', () => {
    expect(employees).toHaveLength(10_000);
  });

  it('gives identical employees on every run, ids included', () => {
    expect(generateEmployees()).toEqual(employees);
  });

  // Pinned values, so a change in the data between two days or two versions is noticed (SD1).
  it('starts with the same known employee', () => {
    expect(employees[0]).toMatchObject({
      id: 'a5cd463c-19cb-4562-94b2-abdf0a1236b3',
      fullName: 'Grace Hall',
      email: 'grace.hall@acme.example',
      hireDate: '2021-06-14',
      salary: { amount: 157000 },
    });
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

  it('keeps the median salary of every pair within 10% of its base salary', () => {
    for (const { country, jobTitle, salaries } of pairs) {
      const ratio = percentile(salaries, 0.5) / BASE_SALARY[country][jobTitle];

      expect(Math.abs(ratio - 1), `${jobTitle} in ${country}`).toBeLessThanOrEqual(0.1);
    }
  });

  it('varies the salaries within every pair', () => {
    for (const { country, jobTitle, salaries } of pairs) {
      const spread = percentile(salaries, 0.75) - percentile(salaries, 0.25);

      expect(spread, `${jobTitle} in ${country}`).toBeGreaterThan(0);
    }
  });

  it('makes between 0.5% and 3% of employees outliers, both high and low', () => {
    let high = 0;
    let low = 0;
    for (const { salaries } of pairs) {
      const p25 = percentile(salaries, 0.25);
      const p75 = percentile(salaries, 0.75);
      const reach = 1.5 * (p75 - p25);
      high += salaries.filter((salary) => salary > p75 + reach).length;
      low += salaries.filter((salary) => salary < p25 - reach).length;
    }

    expect(high).toBeGreaterThan(0);
    expect(low).toBeGreaterThan(0);
    expect((high + low) / employees.length).toBeGreaterThanOrEqual(0.005);
    expect((high + low) / employees.length).toBeLessThanOrEqual(0.03);
  });
});
