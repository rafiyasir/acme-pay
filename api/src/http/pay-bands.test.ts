import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../../test/build-test-app.js';
import {
  countryPay,
  InMemoryPayStatistics,
  payGroup,
} from '../../test/in-memory-pay-statistics.js';
import { GetPayBands } from '../application/get-pay-bands.js';

function appWith(statistics: InMemoryPayStatistics) {
  return buildTestApp({ getPayBands: new GetPayBands(statistics) });
}

describe('GET /api/pay-bands', () => {
  it('returns 200 with the countries and groups, amounts in the currency of the country', async () => {
    const bands = {
      countries: [countryPay()],
      groups: [payGroup({ country: 'US', min: 90_000, max: 210_000 })],
    };

    const response = await request(appWith(new InMemoryPayStatistics({ bands }))).get(
      '/api/pay-bands',
    );

    const inr = (amount: number) => ({ amount, currency: 'INR' });
    const usd = (amount: number) => ({ amount, currency: 'USD' });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      countries: [
        {
          country: 'IN',
          headcount: 6,
          totalPayroll: inr(10_500_000),
          min: inr(910_000),
          max: inr(3_100_000),
          average: inr(1_750_000),
          median: inr(1_700_000),
        },
      ],
      groups: [
        {
          country: 'US',
          jobTitle: 'Software Engineer',
          headcount: 6,
          min: usd(90_000),
          max: usd(210_000),
          average: usd(1_750_000),
          median: usd(1_700_000),
          p25: usd(1_400_000),
          p75: usd(1_900_000),
          whiskerLow: usd(910_000),
          whiskerHigh: usd(2_200_000),
          outlierCount: 1,
        },
      ],
    });
  });
});
