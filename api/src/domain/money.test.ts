import { describe, expect, it } from 'vitest';
import { CurrencyMismatchError, ValidationError } from './errors.js';
import { Money } from './money.js';

describe('Money', () => {
  it('creates money from a whole positive amount and a currency', () => {
    const salary = Money.of(1_840_000, 'INR');

    expect(salary.amount).toBe(1_840_000);
    expect(salary.currency).toBe('INR');
  });

  it('rejects a non-integer amount', () => {
    expect(() => Money.of(1500.5, 'USD')).toThrowError(ValidationError);
    expect(() => Money.of(1500.5, 'USD')).toThrowError(/whole/);
  });

  it('rejects zero and negative amounts', () => {
    expect(() => Money.of(0, 'GBP')).toThrowError(/greater than 0/);
    expect(() => Money.of(-500, 'GBP')).toThrowError(/greater than 0/);
  });

  it('rejects an amount above the sanity cap of its currency', () => {
    expect(() => Money.of(50_000_001, 'INR')).toThrowError(/too large/);
    expect(() => Money.of(2_000_001, 'USD')).toThrowError(/too large/);
  });

  it('accepts an amount exactly at the sanity cap', () => {
    expect(Money.of(50_000_000, 'INR').amount).toBe(50_000_000);
    expect(Money.of(2_000_000, 'USD').amount).toBe(2_000_000);
  });

  it('adds two amounts of the same currency', () => {
    const total = Money.of(100_000, 'EUR').add(Money.of(25_000, 'EUR'));

    expect(total.amount).toBe(125_000);
    expect(total.currency).toBe('EUR');
  });

  it('refuses to add amounts of different currencies', () => {
    const rupees = Money.of(100_000, 'INR');
    const dollars = Money.of(1_000, 'USD');

    expect(() => rupees.add(dollars)).toThrowError(CurrencyMismatchError);
    expect(() => rupees.add(dollars)).toThrowError(/INR and USD/);
  });

  it('refuses to compare amounts of different currencies', () => {
    const pounds = Money.of(80_000, 'GBP');
    const euros = Money.of(90_000, 'EUR');

    expect(() => pounds.compareTo(euros)).toThrowError(CurrencyMismatchError);
  });

  it('compares amounts of the same currency', () => {
    const lower = Money.of(80_000, 'GBP');
    const higher = Money.of(90_000, 'GBP');

    expect(lower.compareTo(higher)).toBeLessThan(0);
    expect(higher.compareTo(lower)).toBeGreaterThan(0);
    expect(lower.compareTo(Money.of(80_000, 'GBP'))).toBe(0);
  });

  it('takes an integer percent of an amount and rounds half up', () => {
    expect(Money.of(1_005, 'INR').percentOf(10).amount).toBe(101);
    expect(Money.of(1_004, 'INR').percentOf(10).amount).toBe(100);
    expect(Money.of(1_000, 'USD').percentOf(12).amount).toBe(120);
  });

  it('keeps the currency when taking a percent', () => {
    expect(Money.of(1_000, 'USD').percentOf(12).currency).toBe('USD');
  });

  it.each([
    [50_010, 4_168],
    [50_009, 4_167],
    [5, 0],
  ])('splits %i a year into %i a month, rounded half up', (annual, monthly) => {
    expect(Money.of(annual, 'GBP').monthlyAmount()).toBe(monthly);
  });

  it('rejects a negative or non-integer percent', () => {
    const salary = Money.of(100_000, 'USD');

    expect(() => salary.percentOf(-10)).toThrowError(RangeError);
    expect(() => salary.percentOf(0.1)).toThrowError(/whole number/);
    expect(() => salary.percentOf(Number.NaN)).toThrowError(/whole number/);
  });
});
