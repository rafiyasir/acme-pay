import { formatCount } from '@/lib/format';

interface PagerProps {
  page: number;
  pageSize: number;
  total: number;
}

const button =
  'h-11 w-11 rounded-full bg-ink text-surface disabled:border disabled:border-pager-line disabled:bg-transparent disabled:text-pager-disabled';

export function Pager({ page, pageSize, total }: PagerProps) {
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 px-2 pt-3 text-muted">
      <span>
        {formatCount(first)}–{formatCount(last)} of {formatCount(total)}
      </span>
      <div className="flex gap-1.5">
        <button type="button" aria-label="Previous page" disabled={page === 1} className={button}>
          ←
        </button>
        <button type="button" aria-label="Next page" disabled={last >= total} className={button}>
          →
        </button>
      </div>
    </div>
  );
}
