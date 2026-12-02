import { User } from 'lucide-react';
import { Link, NavLink } from 'react-router';
import { cn } from '@/lib/utils';
import { SearchPill } from './search-pill';

const pages = [
  { path: '/people', label: 'People' },
  { path: '/pay-bands', label: 'Pay bands' },
];

export function TopBar() {
  return (
    <header className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <Link
        to="/people"
        className="flex min-h-[42px] items-center rounded-full border-[1.5px] border-outline px-4 text-[19px] font-light tracking-[-0.01em] focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:outline-none sm:min-h-[52px] sm:px-[22px] sm:text-[26px]"
      >
        acme pay
      </Link>
      <div className="flex items-center gap-2">
        <nav aria-label="Primary" className="flex gap-1 rounded-full bg-glass p-[5px]">
          {pages.map((page) => (
            <NavLink
              key={page.path}
              to={page.path}
              className={({ isActive }) =>
                cn(
                  'flex min-h-11 items-center rounded-full px-[18px]',
                  isActive && 'bg-ink text-surface',
                )
              }
            >
              {page.label}
            </NavLink>
          ))}
        </nav>
        <SearchPill />
        <span
          role="img"
          aria-label="Signed in as HR Manager"
          className="hidden size-[52px] items-center justify-center rounded-full bg-glass sm:flex"
        >
          <User aria-hidden="true" size={18} strokeWidth={1.7} />
        </span>
      </div>
    </header>
  );
}
