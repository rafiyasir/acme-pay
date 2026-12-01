import { useSearchParams } from 'react-router';
import { readPeopleParams, writePeopleParams, type PeopleParams } from './people-params';

// The URL is the only store of what the screen shows (ADR-010).
export function usePeopleParams() {
  const [query, setQuery] = useSearchParams();
  const params = readPeopleParams(query);

  // Any change but a page change shows other results, so it starts at the first page.
  function change(changes: Partial<PeopleParams>, options?: { replace: boolean }) {
    setQuery(writePeopleParams({ ...params, page: 1, ...changes }), options);
  }

  return [params, change] as const;
}
