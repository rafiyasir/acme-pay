import type { Country } from './countries.js';
import { Money } from './money.js';

export function netSalary(gross: Money, _country: Country) {
  return Money.of(gross.amount - (gross.amount * 10) / 100, gross.currency);
}
