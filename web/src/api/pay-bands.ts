import { z } from 'zod';
import { payBandFetchOptions } from '../lib/fresh-after-save';
import { getJson } from './client';

const money = z.object({ amount: z.number(), currency: z.string() });

// Only the fields the screen reads.
const payGroup = z.object({
  country: z.string(),
  jobTitle: z.string(),
  headcount: z.number(),
  min: money,
  max: money,
  average: money,
  median: money,
  // Null below 5 people (P6).
  p25: money.nullable(),
  p75: money.nullable(),
  whiskerLow: money.nullable(),
  whiskerHigh: money.nullable(),
  outlierCount: z.number().nullable(),
});

const countryPay = z.object({
  country: z.string(),
  headcount: z.number(),
  totalPayroll: money,
  min: money,
  max: money,
  average: money,
  median: money,
});

const payBands = z.object({ countries: z.array(countryPay), groups: z.array(payGroup) });

const outlier = z.object({
  id: z.string(),
  code: z.string(),
  fullName: z.string(),
  salary: money,
  vsMedianPercent: z.number(),
  payPosition: z.enum(['above', 'at', 'below']),
});

const payGroupDetail = payGroup.extend({ outliers: z.array(outlier) });

export type PayGroup = z.infer<typeof payGroup>;
export type CountryPay = z.infer<typeof countryPay>;
export type PayBands = z.infer<typeof payBands>;
export type PayGroupDetail = z.infer<typeof payGroupDetail>;

export async function fetchPayBands() {
  return payBands.parse(await getJson('/api/pay-bands', undefined, payBandFetchOptions()));
}

export async function fetchPayGroup(country: string, jobTitle: string) {
  const query = new URLSearchParams({ country, jobTitle });
  return payGroupDetail.parse(await getJson('/api/pay-bands/group', query, payBandFetchOptions()));
}
