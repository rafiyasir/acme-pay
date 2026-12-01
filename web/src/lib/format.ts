export interface Amount {
  amount: number;
  currency: string;
}

export function formatAmount({ amount, currency }: Amount) {
  // Rupees are grouped in lakhs and crores (DP1).
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  return `${currency} ${amount.toLocaleString(locale)}`;
}
