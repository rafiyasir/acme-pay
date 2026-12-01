// The view of the People screen. The names are the ones the API uses.
export interface PeopleParams {
  search: string;
  country: string[];
  jobTitle: string[];
  department: string[];
  position: string[];
  outliersOnly: boolean;
  sort: string;
  order: string;
  page: number;
}

export const LIST_FILTERS = ['country', 'jobTitle', 'department', 'position'] as const;

export function readPeopleParams(query: URLSearchParams): PeopleParams {
  return {
    search: query.get('search') ?? '',
    country: query.getAll('country'),
    jobTitle: query.getAll('jobTitle'),
    department: query.getAll('department'),
    position: query.getAll('position'),
    outliersOnly: query.get('outliersOnly') === 'true',
    sort: query.get('sort') ?? 'name',
    order: query.get('order') ?? 'asc',
    page: Number(query.get('page') ?? 1),
  };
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
