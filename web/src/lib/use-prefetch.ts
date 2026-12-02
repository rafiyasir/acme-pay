import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { readPeopleParams } from './people-params';
import { employeesQuery, payBandsQuery, payGroupQuery, referenceDataQuery } from './queries';

// Asks for what the person is likely to open next. A failure is ignored: the screen asks again
// when it opens, and shows its own error then.

export function usePrefetchPayBands() {
  const queryClient = useQueryClient();
  useEffect(() => {
    void queryClient.prefetchQuery(payBandsQuery);
    void queryClient.prefetchQuery(referenceDataQuery);
  }, [queryClient]);
}

export function usePrefetchPeople() {
  const queryClient = useQueryClient();
  useEffect(() => {
    void queryClient.prefetchQuery(employeesQuery(readPeopleParams(new URLSearchParams())));
  }, [queryClient]);
}

// For a tile or a row: the handlers that ask for its group on hover or focus.
export function usePrefetchGroup(country: string, jobTitle: string) {
  const queryClient = useQueryClient();
  function prefetch() {
    void queryClient.prefetchQuery(payGroupQuery(country, jobTitle));
  }
  return { onMouseEnter: prefetch, onFocus: prefetch };
}
