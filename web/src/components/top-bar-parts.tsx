import { Link, NavLink } from 'react-router';
import { cn } from '@/lib/utils';

const pages = [
  { path: '/people', label: 'People' },
  { path: '/pay-bands', label: 'Pay bands' },
];

export function Logo() {
  return (
    <Link
      to="/people"
      className="flex min-h-[42px] items-center rounded-full border-[1.5px] border-outline px-4 text-[19px] font-light tracking-[-0.01em] focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:outline-none sm:min-h-[52px] sm:px-[22px] sm:text-[26px]"
    >
      acme pay
    </Link>
  );
}

export function PrimaryNav() {
  return (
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
  );
}
