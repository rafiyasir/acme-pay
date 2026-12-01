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

  percentOf(percent: number) {
    return Money.of(this.roundedShare(percent), this.currency);
  }

  // Subtracts the rounded share, so this amount minus the share always adds up (D5).
  // The share itself can be 0, which is why it is not built as Money first.
  afterDeducting(percent: number) {
    return Money.of(this.amount - this.roundedShare(percent), this.currency);
  }

  // A plain number, because a month of a very small salary rounds to 0 (D4, D5).
  // Adding 6 before dividing by 12 rounds half up with integer arithmetic.
  monthlyAmount() {
    return Math.floor((this.amount + 6) / 12);
  }

  // Negative when this is smaller, zero when equal, positive when larger.
  compareTo(other: Money) {
    this.assertSameCurrency(other);
    return this.amount - other.amount;
  }

  // Integer arithmetic keeps rounding exact: adding 50 before dividing by 100 rounds half up (D5).
  private roundedShare(percent: number) {
    if (!Number.isInteger(percent) || percent < 0) {
      throw new RangeError('Percent must be a whole number of 0 or more');
    }
    return Math.floor((this.amount * percent + 50) / 100);
  }

  private assertSameCurrency(other: Money) {
    if (other.currency !== this.currency) {
      throw new CurrencyMismatchError(this.currency, other.currency);
    }
  }
}
