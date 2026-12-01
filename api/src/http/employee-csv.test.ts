import { describe, expect, it } from 'vitest';
import { directoryRow } from '../../test/in-memory-employee-directory.js';
import type { DirectoryRow } from '../application/ports/employee-directory.js';
import { netSalary } from '../domain/deductions.js';
import type { EmployeeInput } from '../domain/employee.js';
import { csvHeader, csvRow } from './employee-csv.js';

function rowFor(changes: Partial<EmployeeInput> = {}, standing: Partial<DirectoryRow> = {}) {
  const row = { ...directoryRow(changes), ...standing };
  return csvRow({ ...row, netSalary: netSalary(row.employee.salary, row.employee.country) });
}

describe('employee CSV', () => {
  it('has the ten columns of the export in the header row', () => {
    expect(csvHeader).toBe(
      'Name,Email,Job title,Department,Country,Currency,Gross annual,Net annual,vs median (%),Hire date\r\n',
    );
  });

  it('writes an employee as one row in the column order', () => {
    expect(rowFor()).toBe(
      'Asha Rao,asha.rao@acme.example,Software Engineer,Engineering,IN,INR,1840000,1656000,5.1,2024-03-14\r\n',
    );
  });

  it('writes amounts as plain integers, without grouping or a currency symbol', () => {
    const row = rowFor({ country: 'IN', salary: 12_345_678 });

    expect(row).toContain(',INR,12345678,11111110,');
  });

  it('writes a negative vs median as a number, without an apostrophe', () => {
    const row = rowFor({}, { vsMedianPercent: -23.1 });

    expect(row).toContain(',-23.1,');
  });

  it.each(['=', '+', '-', '@'])('prefixes a text value starting with %s', (start) => {
    const row = rowFor({ fullName: `${start}Name`, email: `${start}mail@acme.example` });

    expect(row).toContain(`'${start}Name,'${start}mail@acme.example,`);
  });

  it.each([
    ['a comma', 'Rao, Asha', '"Rao, Asha",'],
    ['a double quote', 'Asha "Ash" Rao', '"Asha ""Ash"" Rao",'],
    ['a line feed', 'Asha\nRao', '"Asha\nRao",'],
    ['a carriage return', 'Asha\rRao', '"Asha\rRao",'],
  ])('quotes a value with %s', (_case, fullName, written) => {
    expect(rowFor({ fullName }).startsWith(written)).toBe(true);
  });

  it('puts the apostrophe of a formula inside the quotes', () => {
    const row = rowFor({ fullName: '=SUM(1,2)' });

    expect(row.startsWith(`"'=SUM(1,2)",`)).toBe(true);
  });
});
