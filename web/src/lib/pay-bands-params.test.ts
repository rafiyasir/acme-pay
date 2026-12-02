import { describe, expect, it } from 'vitest';
import { readPayBandsParams } from './pay-bands-params';

const read = (query: string) => readPayBandsParams(new URLSearchParams(query));

describe('readPayBandsParams', () => {
  it('reads the country and job title of the selected tile', () => {
    expect(read('country=IN&jobTitle=Software%20Engineer')).toEqual({
      country: 'IN',
      jobTitle: 'Software Engineer',
    });
  });

  it('reads the country alone, for the mobile tab', () => {
    expect(read('country=US')).toEqual({ country: 'US', jobTitle: null });
  });

  it('ignores a job title without a country', () => {
    expect(read('jobTitle=Software%20Engineer')).toEqual({ country: null, jobTitle: null });
  });

  it('ignores values the API would reject', () => {
    expect(read('country=XX&jobTitle=Janitor')).toEqual({ country: null, jobTitle: null });
  });
});
