import type { Amount } from '@/lib/format';

interface BandBarProps {
  salary: Amount;
  median: Amount;
  min: Amount;
  max: Amount;
}

// Where a salary sits between the lowest and the highest of its group, with the median marked.
export function BandBar({ salary, median, min, max }: BandBarProps) {
  const place = (amount: Amount) =>
    Math.min(100, Math.max(0, ((amount.amount - min.amount) / (max.amount - min.amount)) * 100));

  return (
    <div
      data-testid="band-bar"
      aria-hidden="true"
      className="relative mt-1.5 h-3.5 rounded-full bg-white/10"
    >
      <div
        className="absolute top-0 left-0 h-3.5 rounded-full bg-lime"
        style={{ width: `${place(salary)}%` }}
      />
      <div
        className="absolute -top-[5px] h-6 w-0.5 bg-white"
        style={{ left: `${place(median)}%` }}
      />
      <div
        className="absolute -top-[3px] size-5 -translate-x-1/2 rounded-full border-4 border-ink bg-white"
        style={{ left: `${place(salary)}%` }}
      />
    </div>
  );
}
