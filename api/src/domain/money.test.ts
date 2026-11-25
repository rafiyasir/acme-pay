import { describe, expect, it } from 'vitest';
import { Money } from './money.js';

describe('Money', () => {
  it('creates money from a whole positive amount and a currency', () => {
    const salary = Money.of(1_840_000, 'INR');

    expect(salary.amount).toBe(1_840_000);
    expect(salary.currency).toBe('INR');
  });
});
