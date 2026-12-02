import { useSearchParams } from 'react-router';
import { readPayBandsParams } from './pay-bands-params';

// The selected tile (or mobile tab), kept in the URL.
export function usePayBandsParams() {
  const [query, setQuery] = useSearchParams();

  return {
    ...readPayBandsParams(query),
    // Replaced by default, so Back does not step through every tile that was looked at.
    select(country: string, jobTitle: string | null, options = { replace: true }) {
      const next = new URLSearchParams(query);
      next.set('country', country);
      if (jobTitle) {
        next.set('jobTitle', jobTitle);
      } else {
        next.delete('jobTitle');
      }
      setQuery(next, options);
    },
  };
}
