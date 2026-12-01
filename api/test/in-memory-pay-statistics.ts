import type {
  CountryPay,
  PayBands,
  PayGroup,
  PayStatistics,
} from '../src/application/ports/pay-statistics.js';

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

// What a test can set up. Everything left out is empty.
type Setup = { bands?: PayBands };

// Calculates nothing: the statistics are SQL, proven by the integration tests.
export class InMemoryPayStatistics implements PayStatistics {
  constructor(private readonly setup: Setup = {}) {}

  async payBands() {
    return this.setup.bands ?? { countries: [], groups: [] };
  }
}
