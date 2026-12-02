import { useQuery } from '@tanstack/react-query';
import type { GroupKey } from './pay-groups';
import { payBandsQuery, payGroupQuery } from './queries';

export function usePayBands() {
  return useQuery(payBandsQuery);
}

// One group with its outliers. Waits until a tile is selected.
export function usePayGroup(group: GroupKey | null) {
  return useQuery({
    ...payGroupQuery(group?.country ?? '', group?.jobTitle ?? ''),
    enabled: group !== null,
  });
}
