import { QueryClient } from '@tanstack/react-query';

// One place for the cache settings, so the app and its tests use the same ones.
export function createQueryClient() {
  return new QueryClient({
    // 30 seconds without asking again, then kept in memory 10 minutes so Back is instant.
    defaultOptions: { queries: { staleTime: 30_000, gcTime: 600_000 } },
  });
}
