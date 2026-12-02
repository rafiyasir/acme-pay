import type { PayGroupDetail } from '@/api/pay-bands';
import { formatAmount, formatCompact } from '@/lib/format';
import { niceAxis, placeBetween } from '@/lib/scale';

// The scale runs from a little below the lowest salary to a little above the highest, so no dot
// sits on an edge and the box is not squeezed into one corner by a scale that starts at 0.
const PADDING = 0.04;
const AXIS = [0, 0.25, 0.5, 0.75, 1];

// Box plot of a group of 5 or more (P2): the middle 50% as a box, the median as a tick, the
// whiskers, and each outlier as a dot. The values come from the API; this only places them.
export function BoxPlot({
  group,
  boxClass = 'bg-lime',
}: {
  group: PayGroupDetail;
  boxClass?: string;
}) {
  const { p25, p75, whiskerLow, whiskerHigh, median } = group;
  if (!p25 || !p75 || !whiskerLow || !whiskerHigh) {
    return null;
  }

  const { currency } = median;
  const padding = (group.max.amount - group.min.amount) * PADDING;
  const { start: low, step } = niceAxis(
    Math.max(0, group.min.amount - padding),
    group.max.amount + padding,
  );
  const high = low + step * (AXIS.length - 1);
  const place = (amount: number) => placeBetween(amount, low, high);
  const boxStart = place(p25.amount);
  const whiskerStart = place(whiskerLow.amount);

  return (
    <div className="flex flex-col gap-2">
      <div
        role="img"
        aria-label={`Box plot of gross salary in ${currency}: median ${formatAmount(median)}, middle 50% from ${formatAmount(p25)} to ${formatAmount(p75)}`}
        className="relative h-10"
      >
        <div className="absolute inset-x-0 top-3.5 h-3 rounded-full bg-white/10" />
        <div
          data-testid="plot-whisker"
          className="absolute top-[19px] h-0.5 bg-white/35"
          style={{
            left: `${whiskerStart}%`,
            width: `${place(whiskerHigh.amount) - whiskerStart}%`,
          }}
        />
        <div
          data-testid="plot-box"
          className={`absolute top-2.5 h-5 rounded-full ${boxClass}`}
          style={{ left: `${boxStart}%`, width: `${place(p75.amount) - boxStart}%` }}
        />
        <div
          data-testid="plot-median"
          className="absolute top-1 -ml-px h-8 w-[3px] rounded-sm bg-white"
          style={{ left: `${place(median.amount)}%` }}
        />
        {group.outliers.map((outlier) => (
          <div
            key={outlier.id}
            data-testid="plot-outlier"
            data-position={outlier.payPosition}
            className={`absolute top-[13px] -ml-[7px] size-3.5 rounded-full border-2 border-ink ${
              outlier.payPosition === 'above' ? 'bg-amber-soft' : 'bg-sky'
            }`}
            style={{ left: `${place(outlier.salary.amount)}%` }}
          />
        ))}
      </div>
      <div aria-hidden="true" className="relative h-4 text-[12.5px] text-on-dark-muted">
        {AXIS.map((share) => (
          <span
            key={share}
            className="absolute top-0"
            style={{
              left: `${share * 100}%`,
              transform: `translateX(${share === 1 ? '-100%' : share === 0 ? '0' : '-50%'})`,
            }}
          >
            {formatCompact({ amount: low + (high - low) * share, currency })}
          </span>
        ))}
      </div>
    </div>
  );
}
