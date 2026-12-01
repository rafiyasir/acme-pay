import { COUNTRIES, DEPARTMENTS, JOB_TITLES, POSITIONS } from './options';

const SORT_FIELDS = ['name', 'salary', 'vsMedian', 'hireDate'] as const;
const SORT_ORDERS = ['asc', 'desc'] as const;

export type SortField = (typeof SORT_FIELDS)[number];
export type SortOrder = (typeof SORT_ORDERS)[number];

// What narrows the list.
export interface PeopleFilterParams {
  search: string;
  country: string[];
  jobTitle: string[];
  department: string[];
  position: string[];
  outliersOnly: boolean;
}

// The view of the People screen. The names are the ones the API uses.
export interface PeopleParams extends PeopleFilterParams {
  sort: SortField;
  order: SortOrder;
  page: number;
}

export const LIST_FILTERS = ['country', 'jobTitle', 'department', 'position'] as const;

// What "Clear filters" removes: everything that narrows the list.
export const NO_FILTERS: PeopleFilterParams = {
  search: '',
  country: [],
  jobTitle: [],
  department: [],
  position: [],
  outliersOnly: false,
};

// Anything the API would reject is dropped, so a bad link still shows the list.
export function readPeopleParams(query: URLSearchParams): PeopleParams {
  const allowed = (name: string, values: string[]) =>
    query.getAll(name).filter((value) => values.includes(value));

  // Trimmed as the API trims it, so the search box does not see a change to send.
  const search = (query.get('search') ?? '').trim();
  const page = Number(query.get('page'));

  return {
    search: search.length <= 254 && !search.includes('\u0000') ? search : '',
    country: allowed('country', COUNTRIES),
    jobTitle: allowed('jobTitle', JOB_TITLES),
    department: allowed('department', DEPARTMENTS),
    position: allowed('position', POSITIONS),
    outliersOnly: query.get('outliersOnly') === 'true',
    sort: SORT_FIELDS.find((field) => field === query.get('sort')) ?? 'name',
    order: SORT_ORDERS.find((order) => order === query.get('order')) ?? 'asc',
    page: Number.isSafeInteger(page) && page >= 1 ? page : 1,
  };
}

// The filters alone, as the filter options and the export take them.
export function writeFilterParams(filters: PeopleFilterParams) {
  return writePeopleParams({ ...filters, sort: 'name', order: 'asc', page: 1 });
}

export function writePeopleParams(params: PeopleParams) {
  const query = new URLSearchParams();

  if (params.search) {
    query.set('search', params.search);
  }
  for (const filter of LIST_FILTERS) {
    for (const value of params[filter]) {
      query.append(filter, value);
    }
  }
  if (params.outliersOnly) {
    query.set('outliersOnly', 'true');
  }
  if (params.sort !== 'name') {
    query.set('sort', params.sort);
  }
  if (params.order !== 'asc') {
    query.set('order', params.order);
  }
  if (params.page !== 1) {
    query.set('page', String(params.page));
  }
  return query;
}

export function filtersOf(params: PeopleParams): PeopleFilterParams {
  const { search, country, jobTitle, department, position, outliersOnly } = params;
  return { search, country, jobTitle, department, position, outliersOnly };
}
