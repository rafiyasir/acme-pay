import { Employee } from '../../domain/employee.js';
import { createRandom } from './random.js';

const EMPLOYEE_COUNT = 10_000;
const RANDOM_SEED = 20261130;

// A version 4 UUID built from the seeded generator. The API rejects ids in any other shape.
function randomUuid(random: () => number) {
  const hex = (length: number) =>
    Array.from({ length }, () => Math.floor(random() * 16).toString(16)).join('');
  const variant = '89ab'[Math.floor(random() * 4)];

  return `${hex(8)}-${hex(4)}-4${hex(3)}-${variant}${hex(3)}-${hex(12)}`;
}

function generateEmployee(random: () => number) {
  // Employee.create would give a random id, so a seeded employee is restored with its own (SD1).
  return Employee.restore(randomUuid(random), {
    fullName: 'Asha Rao',
    email: 'asha.rao@acme.example',
    jobTitle: 'Software Engineer',
    country: 'IN',
    employmentType: 'full-time',
    hireDate: '2024-03-14',
    salary: 1_800_000,
  });
}

export function generateEmployees() {
  const random = createRandom(RANDOM_SEED);
  return Array.from({ length: EMPLOYEE_COUNT }, () => generateEmployee(random));
}
