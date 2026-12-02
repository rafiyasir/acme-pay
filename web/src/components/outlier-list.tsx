import type { UseQueryResult } from '@tanstack/react-query';
import { Link } from 'react-router';
import type { PayGroupDetail } from '@/api/pay-bands';
import { formatAmount } from '@/lib/format';
import type { GroupKey } from '@/lib/pay-groups';
import { Avatar } from './avatar';
import { CornerNotchCard } from './corner-notch-card';
import { DeltaPill } from './delta-pill';
import { Skeleton } from './ui/skeleton';

interface OutlierListProps {
  group: GroupKey;
  query: UseQueryResult<PayGroupDetail>;
}

// The white card beside the drill-down: who is paid far outside the middle 50% of the group.
// If the group did not load, the drill-down already says so, so this card stays out of the way.
export function OutlierList({ group, query }: OutlierListProps) {
  if (query.isError) {
    return null;
  }

  const peopleLink = new URLSearchParams({
    country: group.country,
    jobTitle: group.jobTitle,
    outliersOnly: 'true',
  });

  return (
    <CornerNotchCard
      label="Outliers"
      tone="light"
      action={
        <Link
          to={`/people?${peopleLink}`}
          aria-label="View these outliers"
          className="flex size-12 items-center justify-center rounded-full bg-ink text-[20px] text-surface"
        >
          ↗
        </Link>
      }
    >
      {query.data ? <Outliers group={query.data} /> : <OutliersSkeleton />}
    </CornerNotchCard>
  );
}

function OutliersSkeleton() {
  return (
    <div data-testid="outliers-skeleton" className="flex flex-col gap-3">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

function Outliers({ group }: { group: PayGroupDetail }) {
  return (
    <>
      <div className="flex items-baseline gap-3 pr-14">
        <h3 className="text-[19px] font-normal">Outliers</h3>
        <span className="text-[34px] font-light tracking-[-0.02em]">{group.outliers.length}</span>
      </div>
      <p className="text-[13px] leading-normal text-muted">
        Pay far outside the middle 50% (1.5 × IQR rule). A prompt to review, not a verdict.
      </p>
      {group.outliers.length ? (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {group.outliers.map((outlier) => (
            <li
              key={outlier.id}
              className="flex items-center gap-3 border-b border-row-line px-1.5 py-2"
            >
              <Avatar name={outlier.fullName} code={outlier.code} className="size-[34px]" />
              <Link to={`/people?employee=${outlier.id}`} className="flex-1 no-underline">
                {outlier.fullName}
              </Link>
              <span className="text-[13.5px]">{formatAmount(outlier.salary)}</span>
              <DeltaPill position={outlier.payPosition} percent={outlier.vsMedianPercent} />
            </li>
          ))}
        </ul>
      ) : (
        <p>
          {group.outlierCount === null
            ? 'Too few people to look for outliers'
            : 'No outliers in this group'}
        </p>
      )}
    </>
  );
}
