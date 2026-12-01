import { useSyncExternalStore } from 'react';

// The mobile breakpoint of the design system, the same one Tailwind's `sm` starts at.
const MOBILE = '(width < 640px)';

function subscribe(onChange: () => void) {
  const media = window.matchMedia(MOBILE);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

// For where mobile renders something else. Where only the look differs, use CSS classes.
export function useIsMobile() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(MOBILE).matches);
}
