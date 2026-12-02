import { COUNTRIES, JOB_TITLES } from './options';

// The selected tile of the Pay bands screen. A job title only counts with a country; the mobile
// tabs use the country alone.
export interface PayBandsParams {
  country: string | null;
  jobTitle: string | null;
}

// Anything the API would reject is dropped, so a bad link still shows the screen.
export function readPayBandsParams(query: URLSearchParams): PayBandsParams {
  const country = COUNTRIES.find((code) => code === query.get('country')) ?? null;
  const jobTitle = JOB_TITLES.find((title) => title === query.get('jobTitle')) ?? null;

  return { country, jobTitle: country ? jobTitle : null };
}
