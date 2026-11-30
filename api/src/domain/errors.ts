export class ValidationError extends Error {
  constructor(
    readonly field: string,
    message: string,
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Amounts in different currencies are never added or compared (S6, ADR-003).
export class CurrencyMismatchError extends Error {
  constructor(first: string, second: string) {
    super(`Cannot combine ${first} and ${second} amounts`);
    this.name = 'CurrencyMismatchError';
  }
}
