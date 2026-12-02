import { useQuery } from '@tanstack/react-query';
import { fetchEmployee } from '@/api/employees';
import { NO_AUTO_RETRY } from './query-options';

export function useEmployee(id: string) {
  return useQuery({
    queryKey: ['employee', id],
    queryFn: () => fetchEmployee(id),
    ...NO_AUTO_RETRY,
  });
}
