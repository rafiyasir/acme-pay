import type { Currency } from './countries.js';
import { CurrencyMismatchError, ValidationError } from './errors.js';

// Catches typos like an extra zero (S4).
const MAX_AMOUNT: Record<Currency, number> = {
  INR: 50_000_000,
  USD: 2_000_000,
  GBP: 2_000_000,
  EUR: 2_000_000,
  CAD: 2_000_000,
  SGD: 2_000_000,
};

export class Money {
  private constructor(
    readonly amount: number,
    readonly currency: Currency,
  ) {}

  static of(amount: number, currency: Currency) {
    if (!Number.isInteger(amount)) {
      throw new ValidationError('salary', 'Amount must be a whole number');
    }
    if (amount <= 0) {
      throw new ValidationError('salary', 'Amount must be greater than 0');
    }
    if (amount > MAX_AMOUNT[currency]) {
      throw new ValidationError('salary', `Amount is too large for ${currency}`);
    }
    return new Money(amount, currency);
  }

  add(other: Money) {
    this.assertSameCurrency(other);
    return Money.of(this.amount + other.amount, this.currency);
  }

  // Integer arithmetic keeps rounding exact: adding 50 before dividing by 100 rounds half up (D5).
  multiplyBy(percent: number) {
    if (!Number.isInteger(percent) || percent < 0) {
      throw new RangeError('Percent must be a whole number of 0 or more');
    }
    const rounded = Math.floor((this.amount * percent + 50) / 100);
    return Money.of(rounded, this.currency);
  }

  // Negative when this is smaller, zero when equal, positive when larger.
  compareTo(other: Money) {
    this.assertSameCurrency(other);
    return this.amount - other.amount;
  }

  private assertSameCurrency(other: Money) {
    if (other.currency !== this.currency) {
      throw new CurrencyMismatchError(this.currency, other.currency);
    }
  }
}
