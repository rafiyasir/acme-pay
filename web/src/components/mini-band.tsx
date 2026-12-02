import type { PayGroup } from '@/api/pay-bands';
import { place } from '@/lib/scale';

// The middle 50% of a group as a box on a track, with the median as a tick. `top` is the end of
// the column's scale. A group of fewer than 5 has no band (P6), so it gets a dashed outline.
export function MiniBand({ group, top }: { group: PayGroup; top: number }) {
  const { p25, p75 } = group;

  if (!p25 || !p75) {
    return (
      <span
        data-testid="band-dashed"
        aria-hidden="true"
        className="mt-2.5 block h-2 w-full rounded-full border-[1.5px] border-dashed border-line"
      />
    );
  }

  const start = place(p25.amount, top);
  return (
    <span aria-hidden="true" className="relative mt-2.5 block h-2 w-full rounded-full bg-skeleton">
      <span
        data-testid="band-box"
        className="absolute top-0 h-2 rounded-full bg-lime"
        style={{ left: `${start}%`, width: `${place(p75.amount, top) - start}%` }}
      />
      <span
        data-testid="band-tick"
        className="absolute -top-[3px] h-3.5 w-0.5 rounded-[1px] bg-ink"
        style={{ left: `${place(group.median.amount, top)}%` }}
      />
    </span>
  );
}
