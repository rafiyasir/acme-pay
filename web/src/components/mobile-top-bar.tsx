import { Search } from 'lucide-react';
import { useLocation } from 'react-router';
import { useOpenSearch } from '@/lib/use-open-search';
import { AddEmployeeButton } from './add-employee-button';
import { ExportLink } from './export-link';
import { Logo, PrimaryNav } from './top-bar-parts';

// One row of logo and round buttons, and the navigation on a row of its own.
// Export and add belong to the list, so only People has them.
export function MobileTopBar() {
  const openSearch = useOpenSearch();
  const isPeople = useLocation().pathname === '/people';

  return (
    <header className="flex flex-col items-start gap-3">
      <div className="flex w-full items-center justify-between gap-2">
        <Logo />
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Search"
            onClick={openSearch}
            className="flex size-11 items-center justify-center rounded-full bg-glass"
          >
            <Search aria-hidden="true" size={18} strokeWidth={1.7} />
          </button>
          {isPeople && (
            <>
              <ExportLink />
              <AddEmployeeButton />
            </>
          )}
        </div>
      </div>
      <PrimaryNav />
    </header>
  );
}
