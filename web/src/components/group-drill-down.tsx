import { useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link } from 'react-router';
import { isGone as isGoneError } from '@/api/client';
import type { PayGroupDetail } from '@/api/pay-bands';
import { formatAmount, formatPeople, groupDigits, type Amount } from '@/lib/format';
import { COUNTRY_NAMES } from '@/lib/options';
import type { GroupKey } from '@/lib/pay-groups';
import { BoxPlot } from './box-plot';
import { CornerNotchCard } from './corner-notch-card';
import { ErrorBanner } from './error-banner';
import { Skeleton } from './ui/skeleton';

interface GroupDrillDownProps {
  group: GroupKey;
  query: UseQueryResult<PayGroupDetail>;
}

// The dark card of the selected tile: its median, its range and the box plot.
export function GroupDrillDown({ group, query }: GroupDrillDownProps) {
  const title = `${group.jobTitle} · ${COUNTRY_NAMES[group.country]}`;
  const peopleLink = new URLSearchParams({ country: group.country, jobTitle: group.jobTitle });

  return (
    <CornerNotchCard
      label={title}
      action={
        <Link
          to={`/people?${peopleLink}`}
          aria-label="View these people"
          className="flex size-12 items-center justify-center rounded-full bg-lime text-[20px] text-ink"
        >
          ↗
        </Link>
      }
    >
      <h2 className="pr-14 text-[21px] font-normal">{title}</h2>
      <DrillDownBody query={query} />
    </CornerNotchCard>
  );
}

function DrillDownBody({ query }: { query: UseQueryResult<PayGroupDetail> }) {
  const queryClient = useQueryClient();
  const isGone = isGoneError(query.error);

  // Someone left the group since the matrix was read, so the matrix is out of date.
  useEffect(() => {
    if (isGone) {
      void queryClient.invalidateQueries({ queryKey: ['pay-bands'] });
    }
  }, [isGone, queryClient]);

  if (isGone) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-[19px] font-light">This group has no one in it</p>
        <p className="text-[13.5px] text-on-dark-muted">
          Everyone may have been moved or deleted. The matrix has been refreshed.
        </p>
      </div>
    );
  }
  if (query.isError) {
    return (
      <ErrorBanner
        title="Could not load this group"
        message="The server did not respond."
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (!query.data) {
    return <DrillDownSkeleton />;
  }
  return <DrillDown group={query.data} />;
}

function DrillDownSkeleton() {
  return (
    <div data-testid="group-skeleton" className="flex flex-col gap-4">
      <Skeleton className="h-3.5 w-48 bg-white/10" />
      <Skeleton className="h-14 w-64 bg-white/10" />
      <Skeleton className="h-10 w-full bg-white/10" />
    </div>
  );
}

function DrillDown({ group }: { group: PayGroupDetail }) {
  const { median } = group;
  // A group of fewer than 5 has no band to draw (P6).
  const { p25, p75 } = group;
  const hasBand = p25 !== null && p75 !== null;
  const percentiles: [string, Amount][] =
    p25 && p75
      ? [
          ['25th percentile', p25],
          ['75th percentile', p75],
        ]
      : [];
  const stats: [string, Amount][] = [
    ['Minimum', group.min],
    ...percentiles,
    ['Maximum', group.max],
  ];

  return (
    <>
      <p className="-mt-3 text-[13.5px] text-on-dark-muted">
        {formatPeople(group.headcount)} · gross annual, {median.currency}
      </p>
      <div className="flex flex-wrap items-end gap-8">
        <div className="flex flex-col gap-0.5">
          <span className="text-[62px] leading-none font-light tracking-[-0.03em] text-lime">
            {groupDigits(median.amount, median.currency)}
            <span className="ml-2 text-[16px] tracking-normal text-on-dark-muted">
              {median.currency}
            </span>
          </span>
          <span className="text-on-dark-muted">median</span>
        </div>
        <dl className="m-0 flex flex-wrap gap-6">
          {stats.map(([name, amount]) => (
            <div key={name} className="flex flex-col-reverse gap-0.5">
              <dt className="text-[13px] text-on-dark-muted">{name}</dt>
              <dd className="m-0 text-[21px] font-light">{formatAmount(amount)}</dd>
            </div>
          ))}
        </dl>
      </div>
      {hasBand ? (
        <BoxPlot group={group} />
      ) : (
        <p className="text-[13.5px] text-on-dark-muted">Too few people for a range</p>
      )}
    </>
  );
}
