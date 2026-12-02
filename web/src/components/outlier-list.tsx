import type { UseQueryResult } from '@tanstack/react-query';
import { Link } from 'react-router';
import type { PayGroupDetail } from '@/api/pay-bands';
import { formatAmount, positionWord, type Amount } from '@/lib/format';
import type { GroupKey } from '@/lib/pay-groups';
import { cn } from '@/lib/utils';
import { Avatar } from './avatar';
import { CornerNotchCard } from './corner-notch-card';
import { DeltaPill } from './delta-pill';
import { Skeleton } from './ui/skeleton';

// More than this and the card would outgrow the drill-down beside it; People has the rest.
const MAX_SHOWN = 5;

type Outlier = PayGroupDetail['outliers'][number];

interface OutlierListProps {
  group: GroupKey;
  query: UseQueryResult<PayGroupDetail>;
  // Inside the phone sheet: a plain block, without the notch and its ↗ (the sheet has its own).
  plain?: boolean;
}

// The white card beside the drill-down: who is paid far outside the middle 50% of the group.
// If the group did not load, the drill-down already says so, so this card stays out of the way.
export function OutlierList({ group, query, plain }: OutlierListProps) {
  if (query.isError) {
    return null;
  }

  const peopleLink = new URLSearchParams({
    country: group.country,
    jobTitle: group.jobTitle,
    outliersOnly: 'true',
  });

  const content = query.data ? (
    <Outliers group={query.data} allLink={`/people?${peopleLink}`} plain={plain} />
  ) : (
    <OutliersSkeleton />
  );

  if (plain) {
    return (
      <section aria-label="Outliers" className="flex flex-col gap-3">
        {content}
      </section>
    );
  }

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
      {content}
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

function Outliers({
  group,
  allLink,
  plain,
}: {
  group: PayGroupDetail;
  allLink: string;
  plain?: boolean;
}) {
  const { outliers } = group;

  return (
    <>
      <div className={cn('flex items-baseline gap-3', plain ? 'justify-between' : 'pr-14')}>
        <h3 className="text-[19px] font-normal">Outliers</h3>
        {/* A group of fewer than 5 has no count: 0 would say there are none (P6). */}
        {group.outlierCount !== null &&
          (plain ? (
            <span className="rounded-full bg-amber-soft px-3 py-0.5 text-[12.5px] font-medium text-amber-ink">
              {`${outliers.length} to review`}
            </span>
          ) : (
            <span className="text-[34px] font-light tracking-[-0.02em]">{outliers.length}</span>
          ))}
      </div>
      <p className={cn('text-[13px] leading-normal', plain ? 'text-on-dark-muted' : 'text-muted')}>
        {plain
          ? 'Far from the middle 50%. Worth a look, not a verdict.'
          : 'Pay far outside the middle 50% (1.5 × IQR rule). A prompt to review, not a verdict.'}
      </p>
      {outliers.length ? (
        <>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {outliers.slice(0, MAX_SHOWN).map((outlier) => (
              <li
                key={outlier.id}
                className={cn(
                  'flex min-w-0 items-center gap-2.5 border-b px-1.5 py-2',
                  plain ? 'border-white/12' : 'border-row-line',
                )}
              >
                {/* The colour of this person's dot in the box plot. */}
                <span
                  data-testid="outlier-dot"
                  data-position={outlier.payPosition}
                  aria-hidden="true"
                  className={`size-3.5 shrink-0 rounded-full border-2 border-ink ${
                    outlier.payPosition === 'above' ? 'bg-amber-soft' : 'bg-sky'
                  }`}
                />
                <Avatar name={outlier.fullName} code={outlier.code} className="size-[34px]" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link
                    to={`/people?employee=${outlier.id}`}
                    className={cn('truncate', plain ? 'underline' : 'no-underline')}
                  >
                    {outlier.fullName}
                  </Link>
                  <GapToMedian outlier={outlier} median={group.median} onDark={plain} />
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span
                    className={cn(
                      'shrink-0 whitespace-nowrap',
                      plain ? 'text-[15px] font-medium' : 'text-[13.5px]',
                    )}
                  >
                    {formatAmount(outlier.salary)}
                  </span>
                  <DeltaPill position={outlier.payPosition} percent={outlier.vsMedianPercent} />
                </div>
              </li>
            ))}
          </ul>
          {outliers.length > MAX_SHOWN && (
            <Link to={allLink} className="self-start py-1 text-[13.5px] underline">
              {plain
                ? `See all ${outliers.length} outliers in People`
                : `See all ${outliers.length} in People`}
            </Link>
          )}
        </>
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

// How far the salary is from the group's median, in money. Which side comes from the API.
function GapToMedian({
  outlier,
  median,
  onDark,
}: {
  outlier: Outlier;
  median: Amount;
  onDark?: boolean;
}) {
  if (outlier.payPosition === 'at') {
    return null;
  }
  const gap = {
    amount: Math.abs(outlier.salary.amount - median.amount),
    currency: median.currency,
  };
  return (
    <span className={cn('text-[12.5px]', onDark ? 'text-on-dark-muted' : 'text-muted')}>
      {`${formatAmount(gap)} ${positionWord(outlier.payPosition)}`}
    </span>
  );
}
