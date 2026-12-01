import { describe, expect, it } from 'vitest';
import { formatAmount } from './format';

describe('formatAmount', () => {
  it('writes an INR amount with Indian digit grouping and its code', () => {
    expect(formatAmount({ amount: 1_840_000, currency: 'INR' })).toBe('INR 18,40,000');
  });

  it.each(['USD', 'GBP', 'EUR', 'CAD', 'SGD'])(
    'writes a %s amount with standard grouping and its code',
    (currency) => {
      expect(formatAmount({ amount: 142_000, currency })).toBe(`${currency} 142,000`);
    },
  );
});
