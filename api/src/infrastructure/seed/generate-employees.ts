import { Employee, type EmployeeInput } from '../../domain/employee.js';
import { createRandom } from './random.js';
import {
  BASE_SALARY,
  COUNTRY_SHARES,
  EMPLOYMENT_TYPE_SHARES,
  FIRST_HIRE_DATE,
  JOB_TITLE_SHARES,
  NAMES,
} from './seed-data.js';

const EMPLOYEE_COUNT = 10_000;
const RANDOM_SEED = 20261130;
// A fixed "today", so the same hire dates are valid on every run.
const REFERENCE_DATE = '2026-11-30';

// A version 4 UUID built from the seeded generator. The API rejects ids in any other shape.
function randomUuid(random: () => number) {
  const hex = (length: number) =>
    Array.from({ length }, () => Math.floor(random() * 16).toString(16)).join('');
  const variant = '89ab'[Math.floor(random() * 4)];

  return `${hex(8)}-${hex(4)}-4${hex(3)}-${variant}${hex(3)}-${hex(12)}`;
}

function pickOne<Item>(items: Item[], random: () => number) {
  return items[Math.floor(random() * items.length)];
}

// Picks each key about as often as its percentage says.
function pickByShare<Key extends string>(shares: Record<Key, number>, random: () => number) {
  let remaining = random() * 100;

  for (const [key, share] of Object.entries(shares) as [Key, number][]) {
    remaining -= share;
    if (remaining < 0) return key;
  }
  throw new Error('Shares must add up to 100');
}

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

// Any day from the first hire date up to and including the reference date.
function randomHireDate(random: () => number) {
  const first = Date.parse(FIRST_HIRE_DATE);
  const dayCount = (Date.parse(REFERENCE_DATE) - first) / MILLISECONDS_PER_DAY + 1;
  const day = first + Math.floor(random() * dayCount) * MILLISECONDS_PER_DAY;

  return new Date(day).toISOString().slice(0, 10);
}

function randomBetween(low: number, high: number, random: () => number) {
  return low + random() * (high - low);
}

// Most salaries sit within 20% of the base. About 1.5% are far above or below it,
// so there are outliers to review (SD2, P5).
function randomSalaryFactor(random: () => number) {
  const roll = random();

  if (roll < 0.0075) return randomBetween(1.6, 2, random);
  if (roll < 0.015) return randomBetween(0.4, 0.5, random);
  return randomBetween(0.8, 1.2, random);
}

// Rounded to a whole thousand, as salaries usually are.
function randomSalary(base: number, random: () => number) {
  const factor = randomSalaryFactor(random);

  return Math.round((base * factor) / 1000) * 1000;
}

// The second Asha Rao becomes asha.rao2, so emails stay unique (E2, SD3).
function nextEmail(fullName: string, timesUsed: Map<string, number>) {
  const name = fullName.toLowerCase().replace(' ', '.');
  const count = (timesUsed.get(name) ?? 0) + 1;
  timesUsed.set(name, count);

  return `${name}${count > 1 ? count : ''}@acme.example`;
}

function generateEmployee(random: () => number, timesUsed: Map<string, number>) {
  const country = pickByShare(COUNTRY_SHARES, random);
  const { first, last } = NAMES[country];
  const fullName = `${pickOne(first, random)} ${pickOne(last, random)}`;
  const jobTitle = pickByShare(JOB_TITLE_SHARES, random);
  const input: EmployeeInput = {
    fullName,
    email: nextEmail(fullName, timesUsed),
    jobTitle,
    country,
    employmentType: pickByShare(EMPLOYMENT_TYPE_SHARES, random),
    hireDate: randomHireDate(random),
    salary: randomSalary(BASE_SALARY[country][jobTitle], random),
  };

  // create checks every business rule but picks a random id, so it only validates here.
  // The employee that is kept is restored with a seeded id (SD1).
  const checked = Employee.create(input, REFERENCE_DATE);
  return Employee.restore(randomUuid(random), {
    ...input,
    fullName: checked.fullName,
    email: checked.email,
  });
}

export function generateEmployees() {
  const random = createRandom(RANDOM_SEED);
  const timesUsed = new Map<string, number>();

  return Array.from({ length: EMPLOYEE_COUNT }, () => generateEmployee(random, timesUsed));
}
