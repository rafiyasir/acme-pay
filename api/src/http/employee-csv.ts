// Every row ends with CRLF, the line ending of CSV (RFC 4180).
function csvLine(values: string[]) {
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
