// Currency is set by country and never edited separately (S2).
export const COUNTRY_CURRENCY = {
  IN: 'INR',
  US: 'USD',
  GB: 'GBP',
  DE: 'EUR',
  CA: 'CAD',
  SG: 'SGD',
} as const;

export type Country = keyof typeof COUNTRY_CURRENCY;
export const COUNTRIES = Object.keys(COUNTRY_CURRENCY) as Country[];
export type Currency = (typeof COUNTRY_CURRENCY)[Country];
