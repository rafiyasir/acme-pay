import { Search } from 'lucide-react';
import { COUNTRY_NAMES, POSITION_NAMES } from '@/lib/options';
import type { PeopleParams } from '@/lib/people-params';

function describeView(params: PeopleParams) {
  const countries = params.country.map((code) => COUNTRY_NAMES[code]);
  const positions = params.position.map((position) => POSITION_NAMES[position]);

  return [
    countries.length > 0 && `Country: ${countries.join(', ')}`,
    params.jobTitle.length > 0 && `Job title: ${params.jobTitle.join(', ')}`,
    params.department.length > 0 && `Department: ${params.department.join(', ')}`,
    positions.length > 0 && `Pay position: ${positions.join(', ')}`,
    params.outliersOnly && 'Outliers only',
    params.search && `"${params.search}"`,
  ]
    .filter(Boolean)
    .join(' · ');
}

interface EmptyResultsProps {
  params: PeopleParams;
  onClear: () => void;
}

export function EmptyResults({ params, onClear }: EmptyResultsProps) {
  return (
    <div className="flex flex-col items-center gap-2.5 px-4 py-14 text-center">
      <span
        aria-hidden="true"
        className="flex size-[52px] items-center justify-center rounded-full bg-lime-soft"
      >
        <Search size={22} strokeWidth={1.7} />
      </span>
      <p className="text-[17px]">No employees match these filters</p>
      <p className="text-[13px] text-muted">{describeView(params)}</p>
      <button
        type="button"
        onClick={onClear}
        className="min-h-11 rounded-full bg-ink px-5 text-surface"
      >
        Clear filters
      </button>
    </div>
  );
}
