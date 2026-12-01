import { Employee } from '../../domain/employee.js';

const EMPLOYEE_COUNT = 10_000;

function generateEmployee() {
  return Employee.create(
    {
      fullName: 'Asha Rao',
      email: 'asha.rao@acme.example',
      jobTitle: 'Software Engineer',
      country: 'IN',
      employmentType: 'full-time',
      hireDate: '2024-03-14',
      salary: 1_800_000,
    },
    '2026-11-30',
  );
}

export function generateEmployees() {
  return Array.from({ length: EMPLOYEE_COUNT }, generateEmployee);
}
