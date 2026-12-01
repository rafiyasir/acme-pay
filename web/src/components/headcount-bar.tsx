import { Link } from 'react-router';
import { COUNTRY_NAMES } from '@/lib/options';
import { useFilterOptions } from '@/lib/use-filter-options';
import { SegmentedBar } from './segmented-bar';

// The two names the design shortens to fit their small segments.
const SHORT_NAMES: Record<string, string> = { GB: 'UK', SG: 'SG' };

// The whole organisation, so it asks without any filter and stays still while the list changes.
export function HeadcountBar() {
  const options = useFilterOptions();

  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      {/* Keeps its height while loading, so the page below does not jump. */}
      <div className="min-h-[74px] max-w-[780px] min-w-0 flex-[1_1_520px]">
        {options.data && <CountryShares countries={options.data.countries} />}
      </div>
      <Link
        to="/pay-bands"
        className="flex min-h-[46px] items-center gap-2 rounded-full bg-glass px-[18px]"
      >
        Pay bands ↗
      </Link>
    </div>
  );
}

function CountryShares({ countries }: { countries: { value: string; count: number }[] }) {
  const total = countries.reduce((sum, country) => sum + country.count, 0);
  const withEmployees = countries.filter((country) => country.count > 0);
  const shares = withEmployees.map(({ value, count }) => ({
    code: value,
    share: count,
    text: `${Math.round((count / total) * 100)}%`,
  }));

  return (
    <SegmentedBar
      label={`Headcount by country: ${shares
        .map(({ code, text }) => `${COUNTRY_NAMES[code]} ${text}`)
        .join(', ')}`}
      segments={shares.map(({ code, ...segment }) => ({
        ...segment,
        label: SHORT_NAMES[code] ?? COUNTRY_NAMES[code]!,
      }))}
    />
  );
}
