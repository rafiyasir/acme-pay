import { Search } from 'lucide-react';
import { useEffect, useEffectEvent } from 'react';
import { useOpenSearch } from '@/lib/use-open-search';

// Only the label depends on it: both key combinations work everywhere.
function isAppleDevice() {
  return /Mac|iPhone|iPad/.test(navigator.platform);
}

export function SearchPill() {
  const openSearch = useOpenSearch();

  const onShortcut = useEffectEvent(openSearch);

  // The shortcut lives with the pill that announces it, so it works on every page.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // With Shift or Alt it is another shortcut, or a typed character (AltGr).
      if (event.shiftKey || event.altKey) {
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onShortcut();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <button
      type="button"
      onClick={openSearch}
      className="flex min-h-[52px] items-center gap-2 rounded-full bg-glass px-[18px]"
    >
      <Search aria-hidden="true" size={18} strokeWidth={1.7} />
      Search <span className="text-[12.5px] text-muted">{isAppleDevice() ? '⌘K' : 'Ctrl K'}</span>
    </button>
  );
}
