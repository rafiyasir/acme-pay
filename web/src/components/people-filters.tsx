import { COUNTRY_NAMES, POSITION_NAMES, POSITIONS } from '@/lib/options';
import { filtersOf } from '@/lib/people-params';
import { useFilterOptions } from '@/lib/use-filter-options';
import { usePeopleParams } from '@/lib/use-people-params';
import { FilterMenu } from './filter-menu';

export function PeopleFilters() {
  const [params, change] = usePeopleParams();
  const options = useFilterOptions(filtersOf(params));

  const countries = options.data?.countries.map(({ value, count }) => ({
    value,
    label: COUNTRY_NAMES[value]!,
    count,
  }));

  return (
    <FilterMenu
      label="Country"
      searchLabel="Search countries"
      options={countries ?? []}
      selected={params.country}
      onApply={(country) => change({ country })}
    />
  );
}
