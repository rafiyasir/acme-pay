import { Search } from 'lucide-react';
import { useEffect, useEffectEvent } from 'react';
import { useNavigate } from 'react-router';
import { SEARCH_BOX_ID } from './search-box';

// Only the label depends on it: both key combinations work everywhere.
function isAppleDevice() {
  return /Mac|iPhone|iPad/.test(navigator.platform);
}

export function SearchPill() {
  const navigate = useNavigate();

  function openSearch() {
    const searchBox = document.getElementById(SEARCH_BOX_ID);
    if (searchBox) {
      searchBox.focus();
    } else {
      // Only People has the box. It takes the focus when it appears.
      navigate('/people', { state: { focusSearch: true } });
    }
  }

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
      // Mobile has no search in the header: the box is on the screen itself.
      className="hidden min-h-[52px] items-center gap-2 rounded-full bg-glass px-[18px] sm:flex"
    >
      <Search aria-hidden="true" size={18} strokeWidth={1.7} />
      Search <span className="text-[12.5px] text-muted">{isAppleDevice() ? '⌘K' : 'Ctrl K'}</span>
    </button>
  );
}
