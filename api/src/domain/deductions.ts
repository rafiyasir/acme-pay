import type { Country } from './countries.js';
import { Money } from './money.js';

export function netSalary(gross: Money, country: Country) {
  const percent = country === 'IN' ? 10 : 12;
  return Money.of(gross.amount - (gross.amount * percent) / 100, gross.currency);
}
