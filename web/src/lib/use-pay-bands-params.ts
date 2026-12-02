import { useSearchParams } from 'react-router';
import { readPayBandsParams } from './pay-bands-params';

// The selected tile (or mobile tab), kept in the URL.
export function usePayBandsParams() {
  const [query, setQuery] = useSearchParams();

  return {
    ...readPayBandsParams(query),
    select(country: string, jobTitle: string | null) {
      const next = new URLSearchParams(query);
      next.set('country', country);
      if (jobTitle) {
        next.set('jobTitle', jobTitle);
      } else {
        next.delete('jobTitle');
      }
      // Replaced, so Back does not step through every tile that was looked at.
      setQuery(next, { replace: true });
    },
  };
}
