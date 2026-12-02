const WINDOW_MS = 60_000;
let savedAt: number | null = null;

// Called after a save, add or delete.
export function markSaved() {
  savedAt = Date.now();
}

// The pay band figures the browser kept for a minute are out of date after a save,
// so for that minute the server is asked again.
export function payBandFetchOptions(): RequestInit | undefined {
  const justSaved = savedAt !== null && Date.now() - savedAt < WINDOW_MS;
  return justSaved ? { cache: 'no-cache' } : undefined;
}
