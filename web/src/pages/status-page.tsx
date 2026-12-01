import { useQuery } from '@tanstack/react-query';
import { fetchHealth } from '@/api/health';
import { PageTitle } from '@/components/page-title';
import { Skeleton } from '@/components/ui/skeleton';

const rows = ['API', 'Database'];

export function StatusPage() {
  const health = useQuery({ queryKey: ['health'], queryFn: fetchHealth });

  return (
    <>
      <PageTitle>Status</PageTitle>
      <div className="max-w-md">
        {health.isSuccess ? (
          <StatusCard />
        ) : (
          <>
            <StatusSkeleton />
            <p className="mt-3 text-muted">The server can take about a minute to wake up.</p>
          </>
        )}
      </div>
    </>
  );
}

// Only shown for a healthy answer, so every row is OK.
function StatusCard() {
  return (
    <dl className="flex flex-col gap-3 rounded-card bg-surface p-5">
      {rows.map((row) => (
        <div key={row} className="flex h-6 items-center justify-between">
          <dt className="text-muted">{row}</dt>
          <dd className="font-medium">OK</dd>
        </div>
      ))}
    </dl>
  );
}

// Same rows as the card, so nothing moves when the answer arrives.
function StatusSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading status"
      className="flex flex-col gap-3 rounded-card bg-surface p-5"
    >
      {rows.map((row) => (
        <div key={row} className="flex h-6 items-center justify-between">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-10" />
        </div>
      ))}
    </div>
  );
}
