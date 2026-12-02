import type { KeyboardEvent } from 'react';
import { COUNTRY_NAMES } from '@/lib/options';
import { cn } from '@/lib/utils';

interface CountryTabsProps {
  countries: { code: string; currency: string }[];
  selected: string;
  onSelect: (code: string) => void;
}

// The phone's stand-in for the matrix columns: one tab per country, scrolling sideways inside
// the list. The arrow keys move between tabs, as for any tab list.
export function CountryTabs({ countries, selected, onSelect }: CountryTabsProps) {
  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) {
      return;
    }
    event.preventDefault();
    const next = countries[(index + step + countries.length) % countries.length]!;
    onSelect(next.code);
    // The same buttons stay on the page, so the focus can move now.
    document.getElementById(`country-tab-${next.code}`)?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label="Country"
      className="flex gap-1.5 overflow-x-auto pb-3.5 whitespace-nowrap"
    >
      {countries.map(({ code, currency }, index) => (
        <button
          key={code}
          id={`country-tab-${code}`}
          type="button"
          role="tab"
          aria-selected={code === selected}
          aria-controls="country-panel"
          tabIndex={code === selected ? 0 : -1}
          onClick={() => onSelect(code)}
          onKeyDown={(event) => move(event, index)}
          className={cn(
            'min-h-[42px] shrink-0 rounded-full px-4',
            code === selected ? 'bg-ink text-surface' : 'bg-glass text-ink',
          )}
        >
          {`${COUNTRY_NAMES[code]} · ${currency}`}
        </button>
      ))}
    </div>
  );
}
