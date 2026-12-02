import { skipToken, useQuery } from '@tanstack/react-query';
import { fetchEmployee } from '@/api/employees';
import { NO_AUTO_RETRY } from './query-options';

// With no id, for a new employee, nothing is requested.
export function useEmployee(id: string | null) {
  return useQuery({
    queryKey: ['employee', id],
    queryFn: id === null ? skipToken : () => fetchEmployee(id),
    // Changes made here invalidate it, so reopening a card does not ask again at once.
    staleTime: 60_000,
    ...NO_AUTO_RETRY,
  });
}
