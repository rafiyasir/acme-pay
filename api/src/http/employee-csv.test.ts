import { describe, expect, it } from 'vitest';
import { csvHeader } from './employee-csv.js';

describe('employee CSV', () => {
  it('has the ten columns of the export in the header row', () => {
    expect(csvHeader).toBe(
      'Name,Email,Job title,Department,Country,Currency,Gross annual,Net annual,vs median (%),Hire date\r\n',
    );
  });
});
