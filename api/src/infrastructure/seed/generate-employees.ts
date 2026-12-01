import { Employee, type EmployeeInput } from '../../domain/employee.js';
import { createRandom } from './random.js';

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

function generateEmployee(random: () => number) {
  const input: EmployeeInput = {
    fullName: 'Asha Rao',
    email: 'asha.rao@acme.example',
    jobTitle: 'Software Engineer',
    country: 'IN',
    employmentType: 'full-time',
    hireDate: '2024-03-14',
    salary: 1_800_000,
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
  return Array.from({ length: EMPLOYEE_COUNT }, () => generateEmployee(random));
}
