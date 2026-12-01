import { Skeleton } from '@/components/ui/skeleton';

// How many rows stand in for a page that is loading.
export const SKELETON_ROWS = Array.from({ length: 10 }, (_, row) => row);

// As tall as an employee row, so nothing jumps on arrival.
export function SkeletonRow() {
  return (
    <div className="flex h-[61px] items-center gap-3 px-2.5">
      <Skeleton className="size-[38px] shrink-0" />
      <Skeleton className="h-3 flex-1" />
      <Skeleton className="h-6 w-[72px]" />
    </div>
  );
}
