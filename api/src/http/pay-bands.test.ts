import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildTestApp } from '../../test/build-test-app.js';
import {
  countryPay,
  InMemoryPayStatistics,
  payGroup,
  payGroupDetail,
} from '../../test/in-memory-pay-statistics.js';
import { GetPayBands } from '../application/get-pay-bands.js';
import { GetPayGroup } from '../application/get-pay-group.js';

function appWith(statistics: InMemoryPayStatistics) {
  return buildTestApp({
    getPayBands: new GetPayBands(statistics),
    getPayGroup: new GetPayGroup(statistics),
  });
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

  it('rounds average, median, P25 and P75 half up', async () => {
    const group = payGroup({ average: 100.5, median: 101.5, p25: 90.5, p75: 110.5 });
    const country = countryPay({ average: 100.5, median: 101.5 });
    const bands = { countries: [country], groups: [group] };

    const response = await request(appWith(new InMemoryPayStatistics({ bands }))).get(
      '/api/pay-bands',
    );

    expect(response.body.countries[0]).toMatchObject({
      average: { amount: 101 },
      median: { amount: 102 },
    });
    expect(response.body.groups[0]).toMatchObject({
      average: { amount: 101 },
      median: { amount: 102 },
      p25: { amount: 91 },
      p75: { amount: 111 },
    });
  });

  it('gives a small group no band, whiskers or outlier count', async () => {
    const noBand = {
      p25: null,
      p75: null,
      whiskerLow: null,
      whiskerHigh: null,
      outlierCount: null,
    };
    const bands = { countries: [], groups: [payGroup({ headcount: 4, ...noBand })] };

    const response = await request(appWith(new InMemoryPayStatistics({ bands }))).get(
      '/api/pay-bands',
    );

    expect(response.body.groups[0]).toMatchObject({ headcount: 4, ...noBand });
  });

  it('returns 400 naming any parameter', async () => {
    const response = await request(buildTestApp()).get('/api/pay-bands?country=IN');

    expect(response.status).toBe(400);
    expect(response.body.error.details).toMatchObject([{ field: 'country' }]);
  });
});

const softwareEngineers = '/api/pay-bands/group?country=IN&jobTitle=Software%20Engineer';

describe('GET /api/pay-bands/group', () => {
  it('returns 200 with the statistics and outliers of the group asked for', async () => {
    const statistics = new InMemoryPayStatistics({ group: payGroupDetail() });

    const response = await request(appWith(statistics)).get(softwareEngineers);

    expect(response.status).toBe(200);
    expect(statistics.groupAsked).toEqual({ country: 'IN', jobTitle: 'Software Engineer' });
    expect(response.body).toMatchObject({
      country: 'IN',
      jobTitle: 'Software Engineer',
      headcount: 6,
      median: { amount: 1_700_000, currency: 'INR' },
      outlierCount: 1,
    });
    expect(response.body.outliers).toEqual([
      {
        id: '0b8f6c1e-6a53-4d8e-9a51-3f4d2f0c9b11',
        code: 'EMP-00001',
        fullName: 'Asha Rao',
        salary: { amount: 3_100_000, currency: 'INR' },
        vsMedianPercent: 82.4,
        payPosition: 'above',
      },
    ]);
  });

  it.each([
    ['country', 'jobTitle=QA%20Engineer'],
    ['jobTitle', 'country=IN'],
    ['country', 'country=XX&jobTitle=QA%20Engineer'],
    ['jobTitle', 'country=IN&jobTitle=Astronaut'],
    ['country', 'country=IN&country=US&jobTitle=QA%20Engineer'],
    ['jobTitle', 'country=IN&jobTitle=QA%20Engineer&jobTitle=Data%20Analyst'],
  ])('returns 400 naming %s for "%s"', async (field, query) => {
    const response = await request(buildTestApp()).get(`/api/pay-bands/group?${query}`);

    expect(response.status).toBe(400);
    expect(response.body.error.details).toMatchObject([{ field }]);
  });

  it('returns 400 naming an unknown parameter', async () => {
    const response = await request(buildTestApp()).get(`${softwareEngineers}&department=Data`);

    expect(response.status).toBe(400);
    expect(response.body.error.details).toMatchObject([{ field: 'department' }]);
  });

  it('returns 404 for a group with no employees', async () => {
    const response = await request(buildTestApp()).get(softwareEngineers);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
