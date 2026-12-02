import { QueryClient } from '@tanstack/react-query';

// One place for the cache settings, so the app and its tests use the same ones.
export function createQueryClient() {
  return new QueryClient();
}
