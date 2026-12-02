import { ChevronDown, Search } from 'lucide-react';
import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCount } from '@/lib/format';
import { cn } from '@/lib/utils';
import { ErrorBanner } from './error-banner';

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

interface FilterMenuProps {
  label: string;
  // Left out for a list too short to search.
  searchLabel?: string;
  // Not there while they load, or when loading them failed.
  options?: FilterOption[];
  // Set when loading the options failed.
  onRetry?: () => void;
  // A yes or no choice of its own, shown below the options.
  extra?: FilterOption;
  // The values the URL holds.
  selected: string[];
  onApply: (values: string[]) => void;
}

export function FilterMenu({ label, onApply, ...menu }: FilterMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  const count = menu.selected.length;

  function apply(values: string[]) {
    onApply(values);
    setIsOpen(false);
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        aria-label={count > 0 ? `${label} ${count} selected` : undefined}
        className={cn(
          'flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-surface px-4',
          count > 0 && 'bg-ink text-surface',
        )}
      >
        {label}
        {count > 0 && (
          <span className="min-w-5 rounded-full bg-lime px-[7px] py-px text-[12.5px] text-ink">
            {count}
          </span>
        )}
        <ChevronDown aria-hidden="true" size={16} strokeWidth={1.7} />
      </PopoverTrigger>
      <PopoverContent aria-label={`Filter by ${label.toLowerCase()}`}>
        <MenuBody {...menu} onApply={apply} />
      </PopoverContent>
    </Popover>
  );
}

// Mounted only while the menu is open, so its search and ticks start afresh each time.
function MenuBody({
  searchLabel,
  options,
  onRetry,
  extra,
  selected,
  onApply,
}: Omit<FilterMenuProps, 'label'>) {
  const [search, setSearch] = useState('');
  const [ticked, setTicked] = useState(selected);

  if (onRetry) {
    return <ErrorBanner message="Could not load the options." onRetry={onRetry} />;
  }

  const matching = options?.filter((option) =>
    option.label.toLowerCase().includes(search.toLowerCase()),
  );

  // Each employee has one value per filter, so the counts of the ticked options add up.
  // With nothing ticked the filter lets everyone through.
  const counted = options?.filter((o) => ticked.length === 0 || ticked.includes(o.value));
  const people = counted?.reduce((sum, option) => sum + (option.count ?? 0), 0);
  const hasCounts = options?.every((option) => option.count !== undefined);

  // In the order of the menu, so the same ticks always give the same URL.
  function applyTicks() {
    // Without options nothing could be ticked or unticked, except by "Clear".
    if (!options) {
      onApply(ticked);
      return;
    }
    const all = extra ? [...options, extra] : options;
    onApply(all.map((option) => option.value).filter((value) => ticked.includes(value)));
  }

  function toggle(value: string) {
    setTicked(
      ticked.includes(value) ? ticked.filter((other) => other !== value) : [...ticked, value],
    );
  }

  return (
    <>
      {searchLabel && (
        <label className="flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-card px-3">
          <Search aria-hidden="true" size={15} strokeWidth={2} className="text-muted" />
          <span className="sr-only">{searchLabel}</span>
          <input
            type="search"
            placeholder={searchLabel}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="min-w-0 flex-1 bg-transparent"
          />
        </label>
      )}
      {matching ? (
        matching.map((option) => (
          <Option
            key={option.value}
            option={option}
            isTicked={ticked.includes(option.value)}
            onToggle={() => toggle(option.value)}
          />
        ))
      ) : (
        <OptionSkeleton />
      )}
      {extra && (
        <div className="mt-1 flex shrink-0 flex-col border-t border-row-line pt-1">
          <Option
            option={extra}
            isTicked={ticked.includes(extra.value)}
            onToggle={() => toggle(extra.value)}
          />
        </div>
      )}
      <div className="mt-1 flex shrink-0 justify-between gap-2 border-t border-row-line px-1 pt-2 pb-0.5">
        <button type="button" onClick={() => setTicked([])} className="min-h-11 rounded-full px-4">
          Clear
        </button>
        <button
          type="button"
          onClick={applyTicks}
          className="min-h-11 rounded-full bg-lime px-[22px] font-medium"
        >
          {hasCounts ? `Show ${formatCount(people!)} people` : 'Apply'}
        </button>
      </div>
    </>
  );
}

function OptionSkeleton() {
  return (
    <div role="status" aria-label="Loading options" className="flex flex-col">
      {Array.from({ length: 4 }, (_, row) => (
        <div key={row} className="flex min-h-11 items-center gap-3 px-3">
          <Skeleton className="size-[18px]" />
          <Skeleton className="h-3 flex-1" />
        </div>
      ))}
    </div>
  );
}

interface OptionProps {
  option: FilterOption;
  isTicked: boolean;
  onToggle: () => void;
}

function Option({ option, isTicked, onToggle }: OptionProps) {
  return (
    <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-3 rounded-tile px-3 has-data-[state=checked]:bg-lime-soft">
      <Checkbox checked={isTicked} onCheckedChange={onToggle} />
      <span className="flex-1">{option.label}</span>
      {option.count !== undefined && (
        <span className="text-[12.5px] text-muted">{formatCount(option.count)}</span>
      )}
    </label>
  );
}
