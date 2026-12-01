import type { Country } from './countries.js';
import type { Money } from './money.js';

// Illustrative flat rates, not real tax (D1 to D3, ADR-005). A country not listed has no rule.
const DEDUCTION_RULES: Partial<Record<Country, { name: string; percent: number }>> = {
  IN: { name: 'TDS', percent: 10 },
  US: { name: 'Withholding', percent: 12 },
};

export function netSalary(gross: Money, country: Country) {
  return gross.afterDeducting(DEDUCTION_RULES[country]?.percent ?? 0);
}

export function grossToNet(gross: Money, country: Country) {
  const netAnnual = netSalary(gross, country);

  return {
    rule: DEDUCTION_RULES[country] ?? null,
    deductionAmount: gross.amount - netAnnual.amount,
    netAnnual,
    netMonthly: Math.floor(netAnnual.amount / 12),
  };
}
