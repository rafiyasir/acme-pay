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

// A value that must be unique is already taken, such as the work email (E2).
export class ConflictError extends Error {
  constructor(
    readonly field: string,
    message: string,
  ) {
    super(message);
    this.name = 'ConflictError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}
