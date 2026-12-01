import { z } from 'zod';
import type { EmployeeDetail } from '../application/get-employee.js';
import { employeeListItem, toListItem } from './employee-list-schemas.js';
import { money } from './employee-schemas.js';

// One employee has everything a list item has, plus the deduction and more about their group.
export const employeeDetailResponse = employeeListItem.extend({
  netMonthlySalary: money,
  // null means the country has no deduction rule (D3).
  deduction: z.object({ name: z.string(), percent: z.int(), amount: money }).nullable(),
  groupHeadcount: z.int(),
  groupMin: money,
  groupMax: money,
});

export type EmployeeDetailResponse = z.infer<typeof employeeDetailResponse>;

export function toDetailResponse(detail: EmployeeDetail): EmployeeDetailResponse {
  const { currency } = detail.employee.salary;
  const inCurrency = (amount: number) => ({ amount, currency });
  const { rule, deductionAmount } = detail;

  return {
    ...toListItem(detail),
    netMonthlySalary: inCurrency(detail.netMonthly),
    deduction: rule && { ...rule, amount: inCurrency(deductionAmount) },
    groupHeadcount: detail.groupHeadcount,
    groupMin: inCurrency(detail.groupMin),
    groupMax: inCurrency(detail.groupMax),
  };
}
