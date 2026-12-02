import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { readPeopleParams, writePeopleParams, type PeopleParams } from './people-params';

// The URL is the only store of what the screen shows (ADR-010).
export function usePeopleParams() {
  const [query, setQuery] = useSearchParams();
  // The same object until the URL changes, so effects that depend on it do not re-run every render.
  const params = useMemo(() => readPeopleParams(query), [query]);

  // Any change but a page change shows other results, so it starts at the first page.
  function change(changes: Partial<PeopleParams>, options?: { replace: boolean }) {
    const next = writePeopleParams({ ...params, page: 1, ...changes });
    // The open card or form stays open while the list changes.
    for (const name of ['employee', 'form']) {
      const value = query.get(name);
      if (value) {
        next.set(name, value);
      }
    }
    setQuery(next, options);
  }

  return [params, change] as const;
}
