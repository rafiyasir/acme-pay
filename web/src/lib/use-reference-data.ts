import { useQuery } from '@tanstack/react-query';
import { referenceDataQuery } from './queries';

// The lists never change while the app is open, so one request is enough.
export function useReferenceData() {
  return useQuery(referenceDataQuery);
}
