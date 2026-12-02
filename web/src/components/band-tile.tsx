import type { PayGroup } from '@/api/pay-bands';
import { formatCompact, formatPeople } from '@/lib/format';
import { groupLabel } from '@/lib/pay-groups';
import { usePrefetchGroup } from '@/lib/use-prefetch';
import { cn } from '@/lib/utils';
import { MiniBand } from './mini-band';

interface BandTileProps {
  group: PayGroup;
  // The end of this column's scale.
  top: number;
  selected: boolean;
  onSelect: () => void;
}

export function BandTile({ group, top, selected, onSelect }: BandTileProps) {
  const prefetch = usePrefetchGroup(group.country, group.jobTitle);
  return (
    <button
      type="button"
      {...prefetch}
      aria-pressed={selected}
      aria-label={groupLabel(group)}
      onClick={onSelect}
      className={cn(
        'flex min-h-[88px] flex-col items-stretch rounded-[18px] border-[1.5px] p-3 text-left',
        selected ? 'border-ink bg-lime-soft' : 'border-transparent bg-card hover:bg-lime-soft',
      )}
    >
      <span className="flex items-center justify-between gap-1.5">
        <span className="text-[18px] tracking-[-0.01em]">{formatCompact(group.median)}</span>
        {group.outlierCount ? (
          <span
            data-testid="outlier-pill"
            className="rounded-full bg-amber-soft px-2 py-0.5 text-[12px] font-medium text-amber-ink"
          >
            {group.outlierCount}
          </span>
        ) : null}
      </span>
      <MiniBand group={group} top={top} />
      <span className="mt-2 text-[12.5px] text-muted">
        {group.outlierCount === null
          ? `${formatPeople(group.headcount)} · band needs 5`
          : formatPeople(group.headcount)}
      </span>
    </button>
  );
}

// A role nobody holds in that country. It stays in the grid so the matrix keeps its shape.
export function EmptyTile() {
  return (
    <div className="flex min-h-[88px] flex-col rounded-[18px] bg-card p-3 opacity-60">
      <span className="text-[18px]">No one</span>
      <span aria-hidden="true" className="mt-2.5 block h-2 w-full rounded-full bg-skeleton" />
      <span className="mt-2 text-[12.5px] text-muted">0 people</span>
    </div>
  );
}
