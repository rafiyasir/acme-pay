import { queryOptions } from '@tanstack/react-query';
import { fetchEmployees } from '@/api/employees';
import { fetchPayBands, fetchPayGroup } from '@/api/pay-bands';
import { fetchReferenceData } from '@/api/reference-data';
import type { PeopleParams } from './people-params';
import { NO_AUTO_RETRY } from './query-options';

const FIVE_MINUTES = 5 * 60_000;

// The queries are named once, so a screen and the prefetch before it share one cache entry.
export const referenceDataQuery = queryOptions({
  queryKey: ['reference-data'],
  queryFn: fetchReferenceData,
  staleTime: Infinity,
  ...NO_AUTO_RETRY,
});

export const payBandsQuery = queryOptions({
  queryKey: ['pay-bands'],
  queryFn: fetchPayBands,
  staleTime: FIVE_MINUTES,
  ...NO_AUTO_RETRY,
});

export function payGroupQuery(country: string, jobTitle: string) {
  return queryOptions({
    queryKey: ['pay-group', country, jobTitle],
    queryFn: () => fetchPayGroup(country, jobTitle),
    staleTime: FIVE_MINUTES,
    ...NO_AUTO_RETRY,
  });
}

export function employeesQuery(params: PeopleParams) {
  return queryOptions({
    queryKey: ['employees', params],
    queryFn: () => fetchEmployees(params),
    ...NO_AUTO_RETRY,
  });
}
