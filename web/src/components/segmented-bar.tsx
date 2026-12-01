import { cn } from '@/lib/utils';

export interface Segment {
  label: string;
  share: number;
  // The percentage as shown.
  text: string;
}

// In the order of the design: ink, lime, mint, striped, outlined, dashed.
const looks = [
  'bg-ink text-surface',
  'bg-lime',
  'bg-mint',
  'bg-(image:--stripes)',
  'border-[1.5px] border-ink justify-center',
  'border-[1.5px] border-dashed border-ink justify-center',
];

// Labelled pills sized by their share. A screen reader gets the one sentence in `label`.
export function SegmentedBar({ label, segments }: { label: string; segments: Segment[] }) {
  return (
    <div role="img" aria-label={label} className="flex gap-1.5">
      {segments.map((segment, index) => (
        <div
          key={segment.label}
          style={{ flexGrow: segment.share }}
          className="flex min-w-[52px] basis-0 flex-col gap-2"
        >
          <span className="truncate text-[14px] text-ink-soft">{segment.label}</span>
          <span
            className={cn(
              'flex h-[46px] items-center rounded-full px-3 text-[13px]',
              looks[index % looks.length],
            )}
          >
            {segment.text}
          </span>
        </div>
      ))}
    </div>
  );
}
