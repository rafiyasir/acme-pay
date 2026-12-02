import { useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Link } from 'react-router';
import { isGone as isGoneError } from '@/api/client';
import type { PayGroupDetail } from '@/api/pay-bands';
import { formatAmount, formatPeople, groupDigits, type Amount } from '@/lib/format';
import { COUNTRY_NAMES } from '@/lib/options';
import { useReferenceData } from '@/lib/use-reference-data';
import type { GroupKey } from '@/lib/pay-groups';
import { BoxPlot } from './box-plot';
import { CornerNotchCard } from './corner-notch-card';
import { ErrorBanner } from './error-banner';
import { Skeleton } from './ui/skeleton';

interface GroupDrillDownProps {
  group: GroupKey;
  query: UseQueryResult<PayGroupDetail>;
  // Inside the phone sheet: no card of its own, and the one ↗ is a button at the end.
  plain?: boolean;
}

// The dark card of the selected tile: its median, its range and the box plot.
export function GroupDrillDown({ group, query, plain }: GroupDrillDownProps) {
  const title = `${group.jobTitle} · ${COUNTRY_NAMES[group.country]}`;
  const peopleLink = new URLSearchParams({ country: group.country, jobTitle: group.jobTitle });

  if (plain) {
    return (
      <section aria-label={title} className="flex flex-col gap-4">
        <h2 className="pr-14 text-[21px] font-normal">{group.jobTitle}</h2>
        <DrillDownBody query={query} sheetLink={`/people?${peopleLink}`} />
      </section>
    );
  }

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

function DrillDownBody({
  query,
  sheetLink,
}: {
  query: UseQueryResult<PayGroupDetail>;
  sheetLink?: string;
}) {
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
  return sheetLink ? (
    <SheetDrillDown group={query.data} link={sheetLink} />
  ) : (
    <DrillDown group={query.data} />
  );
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

function LegendItem({ swatch, name }: { swatch: string; name: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span aria-hidden="true" className={`size-2.5 rounded-full ${swatch}`} />
      {name}
    </span>
  );
}

// The same group on a phone: the median large, four figures in two rows, the plot and one button.
function SheetDrillDown({ group, link }: { group: PayGroupDetail; link: string }) {
  const { median, p25, p75 } = group;
  const reference = useReferenceData();
  const department = reference.data?.jobTitles.find(
    (role) => role.name === group.jobTitle,
  )?.department;
  const figures: [string, Amount][] = [
    ['Minimum', group.min],
    ['Maximum', group.max],
  ];
  if (p25 && p75) {
    figures.push(['25th percentile', p25], ['75th percentile', p75]);
  }

  return (
    <>
      <p className="-mt-2 text-[13.5px] text-on-dark-muted">
        {[department, COUNTRY_NAMES[group.country], median.currency, formatPeople(group.headcount)]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <div data-testid="group-median" className="flex items-baseline gap-2">
        <span className="text-[48px] leading-none font-light tracking-[-0.03em]">
          {groupDigits(median.amount, median.currency)}
        </span>
        <span className="text-[13.5px] text-on-dark-muted">{median.currency} median</span>
      </div>
      <dl data-testid="group-figures" className="m-0 grid grid-cols-2 gap-2.5">
        {figures.map(([name, amount]) => (
          <div key={name} className="flex flex-col gap-1 rounded-[18px] bg-white/8 px-4 py-3">
            <dt className="text-[11.5px] tracking-[0.06em] text-on-dark-muted uppercase">{name}</dt>
            <dd className="m-0 text-[17px]">{formatAmount(amount)}</dd>
          </div>
        ))}
      </dl>
      {p25 && p75 ? (
        <>
          <BoxPlot group={group} boxClass="bg-mint" />
          <p
            data-testid="plot-legend"
            className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-on-dark-muted"
          >
            <LegendItem swatch="bg-amber-soft" name="Above" />
            <LegendItem swatch="bg-sky" name="Below" />
            <LegendItem swatch="bg-mint" name="Middle 50%" />
          </p>
        </>
      ) : (
        <p className="text-[13.5px] text-on-dark-muted">Too few people for a range</p>
      )}
      <Link
        to={link}
        className="flex min-h-12 items-center justify-center rounded-full bg-lime font-medium text-ink"
      >
        {`Show ${formatPeople(group.headcount)} ↗`}
      </Link>
    </>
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
