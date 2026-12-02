import type { ReactNode } from 'react';

interface CornerNotchCardProps {
  label: string;
  // The 48px button that sits in the notch.
  action?: ReactNode;
  children: ReactNode;
}

// A dark card with a round bite in its top-right corner (design system, "Corner notch").
export function CornerNotchCard({ label, action, children }: CornerNotchCardProps) {
  return (
    <div className="relative min-w-0">
      <aside
        aria-label={label}
        className="corner-notch flex flex-col gap-5 rounded-card bg-ink p-6 text-on-dark"
      >
        {children}
      </aside>
      {action && <div className="absolute top-0 right-0">{action}</div>}
    </div>
  );
}
