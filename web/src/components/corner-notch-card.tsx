import type { ReactNode } from 'react';

interface CornerNotchCardProps {
  label: string;
  // The 48px button that sits in the notch.
  action?: ReactNode;
  // Dark by default; the outliers card of the Pay bands screen is white.
  tone?: 'dark' | 'light';
  children: ReactNode;
}

// A card with a round bite in its top-right corner (design system, "Corner notch"), dark unless
// `tone` says otherwise.
export function CornerNotchCard({ label, action, tone = 'dark', children }: CornerNotchCardProps) {
  return (
    <div className="relative min-w-0">
      <aside
        aria-label={label}
        className={`corner-notch flex flex-col gap-5 rounded-card p-6 ${
          tone === 'dark' ? 'bg-ink text-on-dark' : 'bg-surface text-ink'
        }`}
      >
        {children}
      </aside>
      {action && <div className="absolute top-0 right-0">{action}</div>}
    </div>
  );
}
