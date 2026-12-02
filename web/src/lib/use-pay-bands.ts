import { useQuery } from '@tanstack/react-query';
import { fetchPayBands, fetchPayGroup } from '@/api/pay-bands';
import type { GroupKey } from './pay-groups';
import { NO_AUTO_RETRY } from './query-options';

export function usePayBands() {
  return useQuery({ queryKey: ['pay-bands'], queryFn: fetchPayBands, ...NO_AUTO_RETRY });
}

// One group with its outliers. Waits until a tile is selected.
export function usePayGroup(group: GroupKey | null) {
  return useQuery({
    queryKey: ['pay-group', group?.country, group?.jobTitle],
    queryFn: () => fetchPayGroup(group!.country, group!.jobTitle),
    enabled: group !== null,
    ...NO_AUTO_RETRY,
  });
}
