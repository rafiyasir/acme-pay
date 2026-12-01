export interface Amount {
  amount: number;
  currency: string;
}

export function formatAmount({ amount, currency }: Amount) {
  return `${currency} ${amount.toLocaleString('en-IN')}`;
}
