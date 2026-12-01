import { Employee } from '../../domain/employee.js';

const EMPLOYEE_COUNT = 10_000;

function generateEmployee() {
  // Employee.create would give a random id, so a seeded employee is restored with its own (SD1).
  return Employee.restore('00000000-0000-4000-8000-000000000000', {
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
  return Array.from({ length: EMPLOYEE_COUNT }, generateEmployee);
}
