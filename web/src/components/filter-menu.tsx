import { ChevronDown } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatCount } from '@/lib/format';

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

interface FilterMenuProps {
  label: string;
  options: FilterOption[];
}

export function FilterMenu({ label, options }: FilterMenuProps) {
  return (
    <Popover>
      <PopoverTrigger className="flex min-h-11 items-center gap-2 rounded-full bg-surface px-4">
        {label}
        <ChevronDown aria-hidden="true" size={16} strokeWidth={1.7} />
      </PopoverTrigger>
      <PopoverContent aria-label={`Filter by ${label.toLowerCase()}`}>
        {options.map((option) => (
          <Option key={option.value} option={option} />
        ))}
      </PopoverContent>
    </Popover>
  );
}

function Option({ option }: { option: FilterOption }) {
  return (
    <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-3 rounded-tile px-3 has-data-[state=checked]:bg-lime-soft">
      <Checkbox />
      <span className="flex-1">{option.label}</span>
      {option.count !== undefined && (
        <span className="text-[12.5px] text-muted">{formatCount(option.count)}</span>
      )}
    </label>
  );
}
