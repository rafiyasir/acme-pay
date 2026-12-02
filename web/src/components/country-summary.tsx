import type { CountryPay } from '@/api/pay-bands';
import { formatAmount, formatCount } from '@/lib/format';
import { COUNTRY_NAMES } from '@/lib/options';

// The figures of one country on a phone (P7), where the table of the desktop would not fit:
// the median large, then the rest as tiles.
export function CountrySummary({ country }: { country: CountryPay }) {
  const tiles = [
    ['Minimum', formatAmount(country.min), ''],
    ['Maximum', formatAmount(country.max), ''],
    ['Average', formatAmount(country.average), ''],
    ['People', formatCount(country.headcount), ''],
    ['Total payroll', formatAmount(country.totalPayroll), 'col-span-2'],
  ];

  return (
    <section
      aria-label={`${COUNTRY_NAMES[country.country]} figures`}
      className="mb-2.5 rounded-card bg-surface p-3"
    >
      <dl className="m-0 grid grid-cols-2 gap-2">
        <div
          data-testid="country-median"
          className="col-span-2 flex flex-col-reverse gap-0.5 rounded-[18px] bg-card px-4 py-3"
        >
          <dt className="text-[12.5px] text-muted">Median</dt>
          <dd className="m-0 text-[26px] leading-tight font-light">
            {formatAmount(country.median)}
          </dd>
        </div>
        {tiles.map(([name, value, span]) => (
          <div
            key={name}
            data-testid="country-tile"
            className={`flex flex-col-reverse gap-0.5 rounded-[18px] bg-card px-4 py-2.5 ${span}`}
          >
            <dt className="text-[12.5px] text-muted">{name}</dt>
            <dd className="m-0 text-[16px]">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
