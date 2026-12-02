import { useQuery } from '@tanstack/react-query';
import { fetchReferenceData } from '@/api/reference-data';
import { NO_AUTO_RETRY } from './query-options';

// The lists never change while the app is open, so one request is enough.
export function useReferenceData() {
  return useQuery({
    queryKey: ['reference-data'],
    queryFn: fetchReferenceData,
    staleTime: Infinity,
    ...NO_AUTO_RETRY,
  });
}
