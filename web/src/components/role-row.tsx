import type { PayGroup } from '@/api/pay-bands';
import { formatCompact, formatPeople } from '@/lib/format';
import { usePrefetchGroup } from '@/lib/use-prefetch';
import { groupLabel } from '@/lib/pay-groups';
import { MiniBand } from './mini-band';

// One role of the selected country on a phone. Opens its sheet.
export function RoleRow({
  group,
  top,
  onOpen,
}: {
  group: PayGroup;
  top: number;
  onOpen: () => void;
}) {
  const prefetch = usePrefetchGroup(group.country, group.jobTitle);
  return (
    <button
      type="button"
      {...prefetch}
      aria-label={groupLabel(group)}
      onClick={onOpen}
      className="flex w-full flex-col rounded-[18px] px-3 py-2.5 text-left"
    >
      <span className="flex items-baseline justify-between gap-2">
        <span className="font-medium">{group.jobTitle}</span>
        <span className="text-[17px]">{formatCompact(group.median)}</span>
      </span>
      <MiniBand group={group} top={top} />
      <span className="mt-2 flex justify-between text-[12.5px] text-muted">
        <span>{formatPeople(group.headcount)}</span>
        <Outliers count={group.outlierCount} />
      </span>
    </button>
  );
}

function Outliers({ count }: { count: number | null }) {
  if (count === null) {
    return <span>band needs 5</span>;
  }
  if (count === 0) {
    return <span>no outliers</span>;
  }
  return (
    <span className="rounded-full bg-amber-soft px-2 font-medium text-amber-ink">
      {count} outliers
    </span>
  );
}

// A role nobody holds in that country. It stays in the list so every country shows the same roles.
export function EmptyRoleRow({ jobTitle }: { jobTitle: string }) {
  return (
    <div className="flex flex-col px-3 py-2.5 opacity-60">
      <span className="flex items-baseline justify-between gap-2">
        <span className="font-medium">{jobTitle}</span>
        <span className="text-[17px]">No one</span>
      </span>
      <span aria-hidden="true" className="mt-2.5 block h-2 w-full rounded-full bg-skeleton" />
      <span className="mt-2 text-[12.5px] text-muted">0 people</span>
    </div>
  );
}
