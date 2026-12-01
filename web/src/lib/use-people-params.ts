import { useSearchParams } from 'react-router';
import { readPeopleParams, writePeopleParams, type PeopleParams } from './people-params';

// The URL is the only store of what the screen shows (ADR-010).
export function usePeopleParams() {
  const [query, setQuery] = useSearchParams();
  const params = readPeopleParams(query);

  function change(changes: Partial<PeopleParams>) {
    setQuery(writePeopleParams({ ...params, ...changes }));
  }

  return [params, change] as const;
}
