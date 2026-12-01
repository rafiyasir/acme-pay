import { describe, expect, it } from 'vitest';
import { grossToNet, netSalary } from './deductions.js';
import { Money } from './money.js';

describe('netSalary', () => {
  it('takes 10% off the gross salary in India', () => {
    expect(netSalary(Money.of(1_840_000, 'INR'), 'IN')).toEqual(Money.of(1_656_000, 'INR'));
  });

  it('takes 12% off the gross salary in the United States', () => {
    expect(netSalary(Money.of(100_000, 'USD'), 'US')).toEqual(Money.of(88_000, 'USD'));
  });

  it.each([
    ['GB', 'GBP'],
    ['DE', 'EUR'],
    ['CA', 'CAD'],
    ['SG', 'SGD'],
  ] as const)('leaves the salary in %s unchanged', (country, currency) => {
    const gross = Money.of(90_000, currency);

    expect(netSalary(gross, country)).toEqual(gross);
  });

  it('rounds the deduction half up, so net is gross minus a whole deduction', () => {
    expect(netSalary(Money.of(1_005, 'INR'), 'IN')).toEqual(Money.of(904, 'INR'));
  });
});

describe('grossToNet', () => {
  it('breaks an Indian salary into TDS of 10%, net annual and net monthly', () => {
    const breakdown = grossToNet(Money.of(1_840_000, 'INR'), 'IN');

    expect(breakdown).toEqual({
      rule: { name: 'TDS', percent: 10 },
      deductionAmount: 184_000,
      netAnnual: Money.of(1_656_000, 'INR'),
      netMonthly: 138_000,
    });
  });

  it('breaks a United States salary into withholding of 12%, with a whole net monthly', () => {
    const breakdown = grossToNet(Money.of(100_000, 'USD'), 'US');

    expect(breakdown).toEqual({
      rule: { name: 'Withholding', percent: 12 },
      deductionAmount: 12_000,
      netAnnual: Money.of(88_000, 'USD'),
      netMonthly: 7_333,
    });
  });

  it.each([
    ['GB', 'GBP'],
    ['DE', 'EUR'],
    ['CA', 'CAD'],
    ['SG', 'SGD'],
  ] as const)('has no rule in %s, so nothing is deducted', (country, currency) => {
    const gross = Money.of(90_000, currency);

    const breakdown = grossToNet(gross, country);

    expect(breakdown).toEqual({
      rule: null,
      deductionAmount: 0,
      netAnnual: gross,
      netMonthly: 7_500,
    });
  });

  it.each([
    [50_010, 4_168],
    [50_009, 4_167],
  ])('rounds net monthly half up: %i a year gives %i a month', (gross, netMonthly) => {
    expect(grossToNet(Money.of(gross, 'GBP'), 'GB').netMonthly).toBe(netMonthly);
  });

  it('gives 0 deduction and 0 a month for a very small salary', () => {
    const breakdown = grossToNet(Money.of(4, 'INR'), 'IN');

    expect(breakdown).toMatchObject({
      deductionAmount: 0,
      netAnnual: Money.of(4, 'INR'),
      netMonthly: 0,
    });
  });
});
