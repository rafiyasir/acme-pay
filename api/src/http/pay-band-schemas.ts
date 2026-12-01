import { z } from 'zod';
import type {
  CountryPay,
  PayBands,
  PayGroup,
  PayGroupDetail,
} from '../application/ports/pay-statistics.js';
import { COUNTRIES, COUNTRY_CURRENCY, type Country } from '../domain/countries.js';
import { JOB_TITLES } from '../domain/job-titles.js';
import { PAY_POSITIONS } from '../domain/pay-position.js';
import { money } from './employee-schemas.js';

const payFigures = {
  headcount: z.int(),
  min: money,
  max: money,
  average: money,
  median: money,
};

const countryPayResponse = z.object({
  country: z.enum(COUNTRIES),
  totalPayroll: money,
  ...payFigures,
});

const payGroupResponse = z.object({
  country: z.enum(COUNTRIES),
  jobTitle: z.enum(JOB_TITLES),
  ...payFigures,
  p25: money.nullable(),
  p75: money.nullable(),
  whiskerLow: money.nullable(),
  whiskerHigh: money.nullable(),
  outlierCount: z.int().nullable(),
});

// Takes no parameters, so a client that sends one learns it has no effect.
export const payBandsQuery = z.strictObject({});

export const payBandsResponse = z.object({
  countries: z.array(countryPayResponse),
  groups: z.array(payGroupResponse),
});

export const payGroupQuery = z.strictObject({
  country: z.enum(COUNTRIES, { error: `Give one of: ${COUNTRIES.join(', ')}` }),
  jobTitle: z.enum(JOB_TITLES, { error: `Give one of: ${JOB_TITLES.join(', ')}` }),
});

const outlierResponse = z.object({
  id: z.uuid(),
  code: z.string(),
  fullName: z.string(),
  salary: money,
  vsMedianPercent: z.number(),
  payPosition: z.enum(PAY_POSITIONS),
});

export const payGroupDetailResponse = payGroupResponse.extend({
  outliers: z.array(outlierResponse),
});

// Turns plain numbers into amounts with the currency of the country (S2).
// An average or percentile can fall between two whole units, so it is rounded half up here.
function amountsIn(country: Country) {
  const currency = COUNTRY_CURRENCY[country];
  return (amount: number) => ({ amount: Math.round(amount), currency });
}

function toCountryPay(pay: CountryPay): z.infer<typeof countryPayResponse> {
  const inCurrency = amountsIn(pay.country);

  return {
    country: pay.country,
    headcount: pay.headcount,
    totalPayroll: inCurrency(pay.totalPayroll),
    min: inCurrency(pay.min),
    max: inCurrency(pay.max),
    average: inCurrency(pay.average),
    median: inCurrency(pay.median),
  };
}

function toPayGroup(group: PayGroup): z.infer<typeof payGroupResponse> {
  const inCurrency = amountsIn(group.country);
  const amountOrNull = (amount: number | null) => (amount === null ? null : inCurrency(amount));

  return {
    country: group.country,
    jobTitle: group.jobTitle,
    headcount: group.headcount,
    min: inCurrency(group.min),
    max: inCurrency(group.max),
    average: inCurrency(group.average),
    median: inCurrency(group.median),
    p25: amountOrNull(group.p25),
    p75: amountOrNull(group.p75),
    whiskerLow: amountOrNull(group.whiskerLow),
    whiskerHigh: amountOrNull(group.whiskerHigh),
    outlierCount: group.outlierCount,
  };
}

export function toPayBandsResponse(bands: PayBands): z.infer<typeof payBandsResponse> {
  return {
    countries: bands.countries.map(toCountryPay),
    groups: bands.groups.map(toPayGroup),
  };
}

export function toPayGroupDetailResponse(
  group: PayGroupDetail,
): z.infer<typeof payGroupDetailResponse> {
  const inCurrency = amountsIn(group.country);

  return {
    ...toPayGroup(group),
    outliers: group.outliers.map((outlier) => ({ ...outlier, salary: inCurrency(outlier.salary) })),
  };
}
