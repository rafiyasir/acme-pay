import type {
  CountryPay,
  PayBands,
  PayGroup,
  PayGroupDetail,
  PayStatistics,
} from '../src/application/ports/pay-statistics.js';
import type { Country } from '../src/domain/countries.js';
import type { JobTitle } from '../src/domain/job-titles.js';

export function countryPay(changes: Partial<CountryPay> = {}): CountryPay {
  return {
    country: 'IN',
    headcount: 6,
    totalPayroll: 10_500_000,
    min: 910_000,
    max: 3_100_000,
    average: 1_750_000,
    median: 1_700_000,
    ...changes,
  };
}

export function payGroup(changes: Partial<PayGroup> = {}): PayGroup {
  return {
    country: 'IN',
    jobTitle: 'Software Engineer',
    headcount: 6,
    min: 910_000,
    max: 3_100_000,
    average: 1_750_000,
    median: 1_700_000,
    p25: 1_400_000,
    p75: 1_900_000,
    whiskerLow: 910_000,
    whiskerHigh: 2_200_000,
    outlierCount: 1,
    ...changes,
  };
}

export function payGroupDetail(changes: Partial<PayGroupDetail> = {}): PayGroupDetail {
  const outlier = {
    id: '0b8f6c1e-6a53-4d8e-9a51-3f4d2f0c9b11',
    code: 'EMP-00001',
    fullName: 'Asha Rao',
    salary: 3_100_000,
    vsMedianPercent: 82.4,
    payPosition: 'above' as const,
  };
  return { ...payGroup(), outliers: [outlier], ...changes };
}

// What a test can set up. Everything left out is empty.
type Setup = { bands?: PayBands; group?: PayGroupDetail };

// Calculates nothing: the statistics are SQL, proven by the integration tests.
export class InMemoryPayStatistics implements PayStatistics {
  groupAsked?: { country: Country; jobTitle: JobTitle };

  constructor(private readonly setup: Setup = {}) {}

  async payBands() {
    return this.setup.bands ?? { countries: [], groups: [] };
  }

  async findGroup(country: Country, jobTitle: JobTitle) {
    this.groupAsked = { country, jobTitle };
    return this.setup.group ?? null;
  }
}
