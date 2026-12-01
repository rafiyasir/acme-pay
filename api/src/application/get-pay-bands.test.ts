import { describe, expect, it } from 'vitest';
import {
  countryPay,
  InMemoryPayStatistics,
  payGroup,
} from '../../test/in-memory-pay-statistics.js';
import { GetPayBands } from './get-pay-bands.js';

describe('GetPayBands', () => {
  it('returns the countries and groups as read', async () => {
    const bands = { countries: [countryPay()], groups: [payGroup()] };
    const getPayBands = new GetPayBands(new InMemoryPayStatistics({ bands }));

    const result = await getPayBands.execute();

    expect(result).toEqual(bands);
  });
});
