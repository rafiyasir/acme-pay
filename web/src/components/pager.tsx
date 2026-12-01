import { formatCount } from '@/lib/format';

interface PagerProps {
  page: number;
  pageSize: number;
  total: number;
  // The range is left out until the new page is there.
  isLoading: boolean;
  onPageChange: (page: number) => void;
}

const button =
  'h-11 w-11 rounded-full bg-ink text-surface disabled:border disabled:border-pager-line disabled:bg-transparent disabled:text-pager-disabled';

export function Pager({ page, pageSize, total, isLoading, onPageChange }: PagerProps) {
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 px-2 pt-3 text-muted">
      <span>
        {!isLoading && `${formatCount(first)}–${formatCount(last)} of ${formatCount(total)}`}
      </span>
      <div className="flex gap-1.5">
        <button
          type="button"
          aria-label="Previous page"
          disabled={page === 1}
          className={button}
          onClick={() => onPageChange(page - 1)}
        >
          ←
        </button>
        <button
          type="button"
          aria-label="Next page"
          disabled={last >= total}
          className={button}
          onClick={() => onPageChange(page + 1)}
        >
          →
        </button>
      </div>
    </div>
  );
}
