import type { Country } from '../../domain/countries.js';
import type { JobTitle } from '../../domain/job-titles.js';
import type { PayPosition } from '../../domain/pay-position.js';

// Amounts are in the country's currency (S2). Average and median are not rounded.
export type PayFigures = {
  headcount: number;
  min: number;
  max: number;
  average: number;
  median: number;
};

// A country's figures cover all its job titles (P7).
export type CountryPay = PayFigures & { country: Country; totalPayroll: number };

// Everyone with the same job title and country (P1).
export type PayGroup = PayFigures & {
  country: Country;
  jobTitle: JobTitle;
  // These are null in a group too small to show a band (P6).
  p25: number | null;
  p75: number | null;
  whiskerLow: number | null;
  whiskerHigh: number | null;
  outlierCount: number | null;
};

export type PayBands = { countries: CountryPay[]; groups: PayGroup[] };

export type Outlier = {
  id: string;
  code: string;
  fullName: string;
  salary: number;
  vsMedianPercent: number;
  payPosition: PayPosition;
};

// One group with its outliers, highest salary first.
export type PayGroupDetail = PayGroup & { outliers: Outlier[] };

// Pay figures worked out over many employees. Employees are read through EmployeeDirectory.
export interface PayStatistics {
  payBands(): Promise<PayBands>;
  findGroup(country: Country, jobTitle: JobTitle): Promise<PayGroupDetail | null>;
}
