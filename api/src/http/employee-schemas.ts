import type { StoredEmployee } from '../application/ports/employee-repository.js';

export type EmployeeResponse = ReturnType<typeof toEmployeeResponse>;

export function toEmployeeResponse({ employee, code }: StoredEmployee) {
  return {
    id: employee.id,
    code,
    fullName: employee.fullName,
    email: employee.email,
    jobTitle: employee.jobTitle,
    department: employee.department,
    country: employee.country,
    employmentType: employee.employmentType,
    hireDate: employee.hireDate,
    salary: { amount: employee.salary.amount, currency: employee.salary.currency },
  };
}
