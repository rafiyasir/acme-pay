import type { ListedEmployee } from '../application/list-employees.js';

// Every row ends with CRLF, the line ending of CSV (RFC 4180).
function csvLine(values: (string | number)[]) {
  return `${values.join(',')}\r\n`;
}

export const csvHeader = csvLine([
  'Name',
  'Email',
  'Job title',
  'Department',
  'Country',
  'Currency',
  'Gross annual',
  'Net annual',
  'vs median (%)',
  'Hire date',
]);

// The values follow the order of the header.
export function csvRow({ employee, netSalary, vsMedianPercent }: ListedEmployee) {
  return csvLine([
    employee.fullName,
    employee.email,
    employee.jobTitle,
    employee.department,
    employee.country,
    employee.salary.currency,
    employee.salary.amount,
    netSalary.amount,
    vsMedianPercent,
    employee.hireDate,
  ]);
}
