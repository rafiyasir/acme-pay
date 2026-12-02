import { Skeleton } from './ui/skeleton';

// What the form shows while its lists, or the form itself, are still loading.
export function FormSkeleton() {
  return (
    <div role="status" aria-label="Loading form" className="flex flex-col gap-4">
      <Skeleton className="h-6 w-40 bg-white/10" />
      <Skeleton className="h-12 rounded-[14px] bg-white/10" />
      <Skeleton className="h-12 rounded-[14px] bg-white/10" />
    </div>
  );
}
