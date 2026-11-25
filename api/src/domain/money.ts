import { ValidationError } from './errors.js';

export type Currency = 'INR' | 'USD' | 'GBP' | 'EUR' | 'CAD' | 'SGD';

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
    return new Money(amount, currency);
  }
}
