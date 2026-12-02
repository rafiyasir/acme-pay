import type { CountryPay } from '@/api/pay-bands';
import { formatAmount, formatCount } from '@/lib/format';
import { COUNTRY_NAMES } from '@/lib/options';

// The figures of one country on a phone (P7), where the table of the desktop would not fit.
export function CountrySummary({ country }: { country: CountryPay }) {
  const figures = [
    ['People', formatCount(country.headcount)],
    ['Total payroll', formatAmount(country.totalPayroll)],
    ['Minimum', formatAmount(country.min)],
    ['Average', formatAmount(country.average)],
    ['Median', formatAmount(country.median)],
    ['Maximum', formatAmount(country.max)],
  ];

  return (
    <section
      aria-label={`${COUNTRY_NAMES[country.country]} figures`}
      className="mb-2.5 rounded-card bg-surface p-4"
    >
      <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3">
        {figures.map(([name, value]) => (
          <div key={name} className="flex flex-col-reverse gap-0.5">
            <dt className="text-[12.5px] text-muted">{name}</dt>
            <dd className="m-0 text-[16px]">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
