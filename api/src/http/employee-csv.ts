import type { ListedEmployee } from '../application/list-employees.js';

// Excel runs text starting with one of these characters as a formula (L4).
const FORMULA_START = /^[=+\-@]/;

// Only for free text. A negative number also starts with "-" and must stay a number.
function asText(value: string) {
  return FORMULA_START.test(value) ? `'${value}` : value;
}

// A value that could be read as a separator or a line end is quoted, with its quotes doubled.
function quoted(value: string | number) {
  const written = String(value);
  return /[",\r\n]/.test(written) ? `"${written.replaceAll('"', '""')}"` : written;
}

// Every row ends with CRLF, the line ending of CSV (RFC 4180).
function csvLine(values: (string | number)[]) {
  return `${values.map(quoted).join(',')}\r\n`;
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

// Tells Excel that the file is UTF-8. Made from its number, because the character is invisible.
const BYTE_ORDER_MARK = String.fromCharCode(0xfeff);

// The whole file, one piece per batch. The header goes out with the first batch, so nothing is
// produced until the first read has worked.
export async function* csvFile(
  batches: AsyncIterable<ListedEmployee[]>,
): AsyncGenerator<string, void> {
  let header = `${BYTE_ORDER_MARK}${csvHeader}`;
  for await (const batch of batches) {
    yield header + batch.map(csvRow).join('');
    header = '';
  }
  // Still unsent when nobody matched.
  if (header) yield header;
}

// The values follow the order of the header.
export function csvRow({ employee, netSalary, vsMedianPercent }: ListedEmployee) {
  return csvLine([
    asText(employee.fullName),
    asText(employee.email),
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
