import { describe, expect, it } from 'vitest';
import { formatAmount, formatDelta } from './format';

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

describe('formatDelta', () => {
  it.each([
    ['above', 8.4, '+8%'],
    ['above', 7.5, '+8%'],
    ['below', -8.6, '−9%'],
  ] as const)('writes %s by %s percent as %s', (position, percent, text) => {
    expect(formatDelta(position, percent)).toBe(text);
  });

  it.each([0, 1.9, -2])('writes "At median" for an at position of %s percent', (percent) => {
    expect(formatDelta('at', percent)).toBe('At median');
  });
});
