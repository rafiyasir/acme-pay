import { User } from 'lucide-react';
import { useIsMobile } from '@/lib/use-is-mobile';
import { MobileTopBar } from './mobile-top-bar';
import { SearchPill } from './search-pill';
import { Logo, PrimaryNav } from './top-bar-parts';

export function TopBar() {
  if (useIsMobile()) {
    return <MobileTopBar />;
  }

  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <Logo />
      <div className="flex items-center gap-2">
        <PrimaryNav />
        <SearchPill />
        <span
          role="img"
          aria-label="Signed in as HR Manager"
          className="flex size-[52px] items-center justify-center rounded-full bg-glass"
        >
          <User aria-hidden="true" size={18} strokeWidth={1.7} />
        </span>
      </div>
    </header>
  );
}
