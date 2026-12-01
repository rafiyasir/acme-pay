import { Search } from 'lucide-react';
import { SEARCH_BOX_ID } from './search-box';

function focusSearch() {
  document.getElementById(SEARCH_BOX_ID)?.focus();
}

export function SearchPill() {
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
