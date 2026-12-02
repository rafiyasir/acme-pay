export interface Amount {
  amount: number;
  currency: string;
}

// The digits of an amount with their grouping, without the code.
export function groupDigits(amount: number, currency: string) {
  // Rupees are grouped in lakhs and crores (DP1).
  return amount.toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US');
}

export function formatAmount({ amount, currency }: Amount) {
  return `${currency} ${groupDigits(amount, currency)}`;
}

// For the pay-band tiles only (DP3): lakhs for rupees, thousands for the rest.
export function formatCompact({ amount, currency }: Amount) {
  if (currency === 'INR') {
    return `${(amount / 100_000).toFixed(1)}L`;
  }
  return `${Math.round(amount / 1000)}k`;
}

export type PayPosition = 'above' | 'at' | 'below';

export function formatDelta(position: PayPosition, percent: number) {
  // The API decides what counts as "at median" (P4), so the percent is not checked again.
  if (position === 'at') {
    return 'At median';
  }
  // A real minus sign, as in the design, is easier to see than a hyphen.
  const sign = position === 'above' ? '+' : '−';
  return `${sign}${Math.round(Math.abs(percent))}%`;
}

// Headcounts, which no currency rule applies to.
export function formatCount(count: number) {
  return count.toLocaleString('en-US');
}

export function formatPeople(count: number) {
  return `${formatCount(count)} ${count === 1 ? 'person' : 'people'}`;
}

export interface Deduction {
  name: string;
  percent: number;
  amount: Amount;
}

// The deduction line of the detail card. Without a rule there is no amount (D3).
export function formatDeduction(deduction: Deduction | null) {
  if (!deduction) {
    return { label: 'No deduction rule', amount: null };
  }
  return {
    label: `${deduction.name} (${deduction.percent}%)`,
    // A real minus sign, as in formatDelta.
    amount: `− ${formatAmount(deduction.amount)}`,
  };
}

export function positionWord(position: PayPosition) {
  return `${position} median`;
}
