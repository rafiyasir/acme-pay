import { Skeleton } from '@/components/ui/skeleton';

// As many rows as a page holds, each as tall as a table row, so nothing jumps on arrival.
export function TableSkeleton() {
  return (
    <div role="status" aria-label="Loading employees" className="flex flex-col gap-0.5 pt-[60px]">
      {Array.from({ length: 10 }, (_, row) => (
        <div key={row} className="flex h-[61px] items-center gap-3 px-2.5">
          <Skeleton className="size-[38px] shrink-0" />
          <Skeleton className="h-3 flex-1" />
          <Skeleton className="h-6 w-[72px]" />
        </div>
      ))}
    </div>
  );
}
