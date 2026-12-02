import type { CountryPay } from '@/api/pay-bands';
import { formatAmount, formatCount } from '@/lib/format';
import { COUNTRY_NAMES } from '@/lib/options';

const HEADERS = ['Country', 'People', 'Total payroll', 'Minimum', 'Average', 'Median', 'Maximum'];

// What each country pays and costs (P7), across all its roles. One row per country: amounts of
// different currencies are never added or lined up to compare (S6).
export function CountryFigures({ countries }: { countries: CountryPay[] }) {
  return (
    <section aria-labelledby="by-country" className="rounded-card bg-surface p-5">
      <h2 id="by-country" className="text-[19px] font-normal">
        By country
      </h2>
      <p className="mt-1 mb-3 text-[13.5px] text-muted">
        All roles together, each country in its own currency. Rows are not comparable with each
        other.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="border-b-[1.5px] border-dotted border-line text-muted">
              {HEADERS.map((header, index) => (
                <th
                  key={header}
                  scope="col"
                  className={`px-2.5 py-2 font-normal ${index === 0 ? '' : 'text-right'}`}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {countries.map((country) => (
              <tr key={country.country} className="border-b border-row-line last:border-0">
                <th scope="row" className="px-2.5 py-3 font-medium">
                  {COUNTRY_NAMES[country.country]}
                </th>
                <td className="px-2.5 py-3 text-right">{formatCount(country.headcount)}</td>
                <td className="px-2.5 py-3 text-right">{formatAmount(country.totalPayroll)}</td>
                <td className="px-2.5 py-3 text-right">{formatAmount(country.min)}</td>
                <td className="px-2.5 py-3 text-right">{formatAmount(country.average)}</td>
                <td className="px-2.5 py-3 text-right">{formatAmount(country.median)}</td>
                <td className="px-2.5 py-3 text-right">{formatAmount(country.max)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
