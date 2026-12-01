import { formatDelta, type PayPosition } from '@/lib/format';
import { cn } from '@/lib/utils';

const looks: Record<PayPosition, string> = {
  above: 'bg-lime text-lime-ink',
  at: 'bg-skeleton text-ink-soft',
  below: 'bg-sky text-sky-ink',
};

export function DeltaPill({ position, percent }: { position: PayPosition; percent: number }) {
  return (
    <span
      className={cn(
        'inline-block min-w-[72px] rounded-full px-3 py-[7px] text-center text-[13px] font-medium whitespace-nowrap',
        looks[position],
      )}
    >
      {formatDelta(position, percent)}
    </span>
  );
}
