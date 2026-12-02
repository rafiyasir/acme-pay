import { useEffect, useState } from 'react';

const SLOW_AFTER_MS = 3000;

// True once something has been loading for 3 seconds, as on a server that is waking up.
export function useSlowLoading(isLoading: boolean) {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setIsSlow(false);
      return;
    }
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [isLoading]);

  return isSlow;
}
