import { describe, expect, it } from 'vitest';
import { netSalary } from './deductions.js';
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
