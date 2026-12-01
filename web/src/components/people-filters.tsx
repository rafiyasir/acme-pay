import { useQuery } from '@tanstack/react-query';
import { fetchFilterOptions } from '@/api/employees';
import { COUNTRY_NAMES } from '@/lib/options';
import { NO_AUTO_RETRY } from '@/lib/query-options';
import { FilterMenu } from './filter-menu';

export function PeopleFilters() {
  const options = useQuery({
    queryKey: ['filter-options'],
    queryFn: () => fetchFilterOptions(),
    ...NO_AUTO_RETRY,
  });

  const countries = options.data?.countries.map(({ value, count }) => ({
    value,
    label: COUNTRY_NAMES[value]!,
    count,
  }));

  return <FilterMenu label="Country" options={countries ?? []} />;
}
