import type { Country } from './countries.js';
import { Money } from './money.js';

// Illustrative flat rates, not real tax (D1 to D3, ADR-005). A country not listed has no rule.
const DEDUCTION_PERCENT: Partial<Record<Country, number>> = { IN: 10, US: 12 };

export function netSalary(gross: Money, country: Country) {
  const percent = DEDUCTION_PERCENT[country] ?? 0;
  return Money.of(gross.amount - (gross.amount * percent) / 100, gross.currency);
}
