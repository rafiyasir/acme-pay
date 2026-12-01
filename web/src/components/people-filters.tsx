import { COUNTRY_NAMES, POSITION_NAMES, POSITIONS } from '@/lib/options';
import { filtersOf } from '@/lib/people-params';
import { useFilterOptions } from '@/lib/use-filter-options';
import { usePeopleParams } from '@/lib/use-people-params';
import { FilterMenu } from './filter-menu';

// The three filters the API counts.
const menus = [
  { filter: 'country', counts: 'countries', label: 'Country', searchLabel: 'Search countries' },
  { filter: 'jobTitle', counts: 'jobTitles', label: 'Job title', searchLabel: 'Search job titles' },
  {
    filter: 'department',
    counts: 'departments',
    label: 'Department',
    searchLabel: 'Search departments',
  },
] as const;

export function PeopleFilters() {
  const [params, change] = usePeopleParams();
  const options = useFilterOptions(filtersOf(params));

  const countedMenus = menus.map(({ filter, counts, label, searchLabel }) => (
    <FilterMenu
      key={filter}
      label={label}
      searchLabel={searchLabel}
      options={(options.data?.[counts] ?? []).map(({ value, count }) => ({
        value,
        // Only countries come as codes. Titles and departments are their own names.
        label: COUNTRY_NAMES[value] ?? value,
        count,
      }))}
      selected={params[filter]}
      onApply={(values) => change({ [filter]: values })}
    />
  ));

  return (
    <>
      {countedMenus}
      <FilterMenu
        label="Pay position"
        options={POSITIONS.map((value) => ({ value, label: POSITION_NAMES[value]! }))}
        selected={params.position}
        onApply={(position) => change({ position })}
      />
    </>
  );
}
