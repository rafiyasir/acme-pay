import type { ReactNode } from 'react';

interface NotchedPanelProps {
  label: string;
  // Sits in the raised tab on the left.
  tab: ReactNode;
  // Sits beside the tab, in the step down on the right.
  actions?: ReactNode;
  children: ReactNode;
}

export function NotchedPanel({ label, tab, actions, children }: NotchedPanelProps) {
  return (
    <section aria-label={label}>
      <div className="flex items-stretch">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 rounded-t-panel bg-card p-3 sm:p-5 sm:pb-4">
          {tab}
        </div>
        {actions && (
          <div className="relative flex shrink-0 items-center gap-2 pb-[18px] pl-3 sm:pl-[18px]">
            <div aria-hidden="true" className="notch-fillet" />
            {actions}
          </div>
        )}
      </div>
      <div
        className={`rounded-b-panel bg-card px-3 pb-3 sm:px-4 sm:pb-4 ${actions ? 'rounded-tr-panel' : ''}`}
      >
        {children}
      </div>
    </section>
  );
}
