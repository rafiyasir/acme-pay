export type Currency = 'INR' | 'USD' | 'GBP' | 'EUR' | 'CAD' | 'SGD';

export class Money {
  private constructor(
    readonly amount: number,
    readonly currency: Currency,
  ) {}

  static of(amount: number, currency: Currency) {
    return new Money(amount, currency);
  }
}
