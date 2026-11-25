import { describe, expect, it } from 'vitest';
import { COUNTRY_CURRENCY } from './countries.js';

describe('COUNTRY_CURRENCY', () => {
  it('sets the currency from the country', () => {
    expect(COUNTRY_CURRENCY).toEqual({
      IN: 'INR',
      US: 'USD',
      GB: 'GBP',
      DE: 'EUR',
      CA: 'CAD',
      SG: 'SGD',
    });
  });
});
