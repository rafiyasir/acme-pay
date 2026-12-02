import { formatCount } from '@/lib/format';
import { useFilterOptions } from '@/lib/use-filter-options';
import { useReferenceData } from '@/lib/use-reference-data';
import { Skeleton } from './ui/skeleton';

// "10,000 people · 6 countries": the whole organisation, whatever the filters say.
export function CountLine() {
  const options = useFilterOptions();
  const reference = useReferenceData();

  if (options.isError || reference.isError) {
    return null;
  }
  if (!options.data || !reference.data) {
    return <Skeleton data-testid="count-skeleton" className="h-4 w-40" />;
  }

  const people = options.data.countries.reduce((sum, country) => sum + country.count, 0);
  return (
    <p className="text-[14px] text-muted">
      {`${formatCount(people)} people · ${reference.data.countries.length} countries`}
    </p>
  );
}
