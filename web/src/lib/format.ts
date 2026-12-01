export interface Amount {
  amount: number;
  currency: string;
}

export function formatAmount({ amount, currency }: Amount) {
  // Rupees are grouped in lakhs and crores (DP1).
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return `${currency} ${amount.toLocaleString(locale)}`;
}

export type PayPosition = 'above' | 'at' | 'below';

export function formatDelta(position: PayPosition, percent: number) {
  // A real minus sign, as in the design, is easier to see than a hyphen.
  const sign = position === 'above' ? '+' : '−';
  return `${sign}${Math.round(Math.abs(percent))}%`;
}
