import { useQuery } from '@tanstack/react-query';
import { fetchFilterOptions } from '@/api/employees';
import { NO_FILTERS, type PeopleFilterParams } from './people-params';
import { NO_AUTO_RETRY } from './query-options';

// Headcount per option under the given search and filters.
export function useFilterOptions(filters: PeopleFilterParams = NO_FILTERS) {
  return useQuery({
    queryKey: ['filter-options', filters],
    queryFn: () => fetchFilterOptions(filters),
    ...NO_AUTO_RETRY,
  });
}
