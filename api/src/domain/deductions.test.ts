import { describe, expect, it } from 'vitest';
import { netSalary } from './deductions.js';
import { Money } from './money.js';

describe('netSalary', () => {
  it('takes 10% off the gross salary in India', () => {
    expect(netSalary(Money.of(1_840_000, 'INR'), 'IN')).toEqual(Money.of(1_656_000, 'INR'));
  });
});
