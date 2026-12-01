import { Search } from 'lucide-react';
import { useEffect } from 'react';
import { SEARCH_BOX_ID } from './search-box';

function focusSearch() {
  document.getElementById(SEARCH_BOX_ID)?.focus();
}

export function SearchPill() {
  // The shortcut lives with the pill that announces it, so it works on every page.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        focusSearch();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <button
      type="button"
      onClick={focusSearch}
      // Mobile has no search in the header: the box is on the screen itself.
      className="hidden min-h-[52px] items-center gap-2 rounded-full bg-glass px-[18px] sm:flex"
    >
      <Search aria-hidden="true" size={18} strokeWidth={1.7} />
      Search <span className="text-[12.5px] text-muted">⌘K</span>
    </button>
  );
}
