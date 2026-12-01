import { useQuery } from '@tanstack/react-query';
import { DatabaseDownError, fetchHealth } from '@/api/health';
import { ErrorBanner } from '@/components/error-banner';
import { PageTitle } from '@/components/page-title';
import { Skeleton } from '@/components/ui/skeleton';

const rows = ['API', 'Database'];

export function StatusPage() {
  return (
    <>
      <PageTitle>Status</PageTitle>
      <div className="max-w-md">
        <HealthResult />
      </div>
    </>
  );
}

function HealthResult() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealth,
    // An old "OK" says nothing about now, so the answer is dropped when the page is left.
    gcTime: 0,
    // "Try again" is the only retry.
    retry: false,
    refetchOnWindowFocus: false,
    // Without this, a browser that is offline never sends the request and the skeleton stays.
    // It also stops a retry when the browser reconnects.
    networkMode: 'always',
  });

  if (health.isSuccess) {
    return <StatusCard />;
  }
  if (health.isError) {
    const message =
      health.error instanceof DatabaseDownError
        ? 'The database is not responding.'
        : 'The server did not respond.';
    return <ErrorBanner message={message} onRetry={() => health.refetch()} />;
  }
  return <StatusSkeleton />;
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

// Same rows as the card, so they stay in place when the answer arrives.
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
      {/* Inside the card: muted text is too faint on the frame behind it. */}
      <p className="text-muted">The server can take about a minute to wake up.</p>
    </div>
  );
}
