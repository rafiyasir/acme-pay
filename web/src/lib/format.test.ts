import { describe, expect, it } from 'vitest';
import {
  formatAmount,
  formatCompact,
  formatDeduction,
  formatDelta,
  formatPeople,
  positionWord,
} from './format';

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

describe('formatDeduction', () => {
  it('writes the India rule with its rate and the amount taken off', () => {
    const deduction = { name: 'TDS', percent: 10, amount: { amount: 184_000, currency: 'INR' } };
    expect(formatDeduction(deduction)).toEqual({ label: 'TDS (10%)', amount: '− INR 1,84,000' });
  });

  it('writes the United States rule', () => {
    const deduction = {
      name: 'Withholding',
      percent: 12,
      amount: { amount: 12_000, currency: 'USD' },
    };
    expect(formatDeduction(deduction)).toEqual({
      label: 'Withholding (12%)',
      amount: '− USD 12,000',
    });
  });

  it('writes "No deduction rule" with no amount when there is no rule (D3)', () => {
    expect(formatDeduction(null)).toEqual({ label: 'No deduction rule', amount: null });
  });
});

describe('positionWord', () => {
  it.each([
    ['above', 'above median'],
    ['below', 'below median'],
    ['at', 'at median'],
  ] as const)('writes %s as "%s"', (position, word) => {
    expect(positionWord(position)).toBe(word);
  });
});

describe('formatCompact', () => {
  it('writes an INR amount in lakhs with one decimal (DP3)', () => {
    expect(formatCompact({ amount: 1_700_000, currency: 'INR' })).toBe('17.0L');
  });

  it('writes other currencies in thousands, rounded (DP3)', () => {
    expect(formatCompact({ amount: 134_600, currency: 'USD' })).toBe('135k');
  });
});

describe('formatPeople', () => {
  it('writes a headcount with grouping and the plural', () => {
    expect(formatPeople(1240)).toBe('1,240 people');
  });

  it('writes one person in the singular', () => {
    expect(formatPeople(1)).toBe('1 person');
  });
});
