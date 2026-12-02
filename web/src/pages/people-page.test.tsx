import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { employeePage, fakeApi, filterOptions, tenEmployees } from '../test/fake-api';
import { renderApp } from '../test/render-app';

let api: ReturnType<typeof fakeApi>;

beforeEach(() => {
  api = fakeApi();
});

const address = () => screen.getByLabelText('Current address');

describe('people table', () => {
  it('requests the employees with the parameters in the URL', async () => {
    renderApp('/people?search=rao&country=IN&country=US&sort=salary&order=desc&page=2');

    await waitFor(() =>
      expect(api.requestsTo('/api/employees')).toContain(
        '/api/employees?search=rao&country=IN&country=US&sort=salary&order=desc&page=2',
      ),
    );
  });

  it('shows name, initials, job title, department, country, gross, net and vs median', async () => {
    renderApp();

    const row = await screen.findByRole('row', { name: /Asha Rao/ });

    expect(
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual([
      'ARAsha Rao',
      'Software Engineer',
      'Engineering',
      'India',
      'INR 18,40,000',
      'INR 16,56,000',
      '+8%',
    ]);
  });

  it('shows skeleton rows while the list is loading', () => {
    api.answer('/api/employees', () => new Promise(() => {}));

    renderApp();

    expect(screen.getByRole('status', { name: 'Loading employees' })).toBeInTheDocument();
    for (const filter of ['Country', 'Job title', 'Department', 'Pay position']) {
      expect(screen.getByRole('button', { name: filter })).toBeEnabled();
    }
    expect(screen.getByRole('searchbox', { name: 'Search employees' })).toBeEnabled();
  });

  it('shows which of the employees are listed, with Previous disabled on the first page', async () => {
    api.list({ items: tenEmployees(), total: 10_000 });

    renderApp();

    expect(await screen.findByText('1–10 of 10,000')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Next page' })).toHaveAttribute(
      'aria-disabled',
      'false',
    );
  });

  it('moves between pages with Next and Previous, and stops at the last one', async () => {
    api.answer('/api/employees', (query) => {
      const page = Number(query.get('page') ?? 1);
      return Response.json(employeePage({ items: tenEmployees(), page, total: 20 }));
    });
    const user = renderApp();

    await user.click(await screen.findByRole('button', { name: 'Next page' }));

    expect(await screen.findByText('11–20 of 20')).toBeInTheDocument();
    expect(address()).toHaveTextContent('/people?page=2');
    expect(api.requestsTo('/api/employees').at(-1)).toBe('/api/employees?page=2');
    const next = screen.getByRole('button', { name: 'Next page' });
    expect(next).toHaveAttribute('aria-disabled', 'true');
    // A really disabled button would drop the keyboard focus.
    expect(next).toBeEnabled();
    expect(next).toHaveFocus();
    await user.click(next);
    expect(address()).toHaveTextContent('/people?page=2');

    await user.click(screen.getByRole('button', { name: 'Previous page' }));

    expect(await screen.findByText('1–10 of 20')).toBeInTheDocument();
    expect(address()).toHaveTextContent(/\/people$/);
  });

  it('goes to the last page when the page is past the end', async () => {
    api.answer('/api/employees', (query) => {
      const page = Number(query.get('page') ?? 1);
      const items = page > 3 ? [] : tenEmployees();
      return Response.json(employeePage({ items, page, total: 30 }));
    });

    renderApp('/people?country=IN&page=9');

    expect(await screen.findByText('21–30 of 30')).toBeInTheDocument();
    expect(address()).toHaveTextContent('/people?country=IN&page=3');
  });

  it('sorts ascending on a sortable header, then descending, and marks the header', async () => {
    const user = renderApp();
    const header = (name: string) => screen.getByRole('columnheader', { name });
    await screen.findByRole('table');
    expect(header('Name')).toHaveAttribute('aria-sort', 'ascending');

    await user.click(screen.getByRole('button', { name: 'Gross salary' }));

    expect(address()).toHaveTextContent('/people?sort=salary');
    expect(await screen.findByRole('columnheader', { name: 'Gross salary' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    expect(header('Name')).not.toHaveAttribute('aria-sort');

    await user.click(screen.getByRole('button', { name: 'Gross salary' }));

    expect(address()).toHaveTextContent('/people?sort=salary&order=desc');
    expect(await screen.findByRole('columnheader', { name: 'Gross salary' })).toHaveAttribute(
      'aria-sort',
      'descending',
    );

    await user.click(await screen.findByRole('button', { name: 'vs median' }));

    expect(address()).toHaveTextContent('/people?sort=vsMedian');
    expect(screen.queryByRole('button', { name: 'Net salary' })).not.toBeInTheDocument();
  });

  it('goes back to page 1 when the sort changes', async () => {
    api.list({ items: tenEmployees(), page: 3, total: 40 });
    const user = renderApp('/people?country=IN&page=3');

    await user.click(await screen.findByRole('button', { name: 'Gross salary' }));

    expect(address()).toHaveTextContent(/\/people\?country=IN&sort=salary$/);
  });

  it.each(['Next page', 'Gross salary'])(
    'keeps the headers, the pager and the focus on "%s" while the new view loads',
    async (name) => {
      // The first view answers, any other stays loading.
      api.answer('/api/employees', (query) =>
        query.size === 0
          ? Response.json(employeePage({ items: tenEmployees(), total: 40 }))
          : new Promise(() => {}),
      );
      const user = renderApp();
      await screen.findByText('1–10 of 40');
      const button = screen.getByRole('button', { name });

      await user.click(button);

      expect(screen.getByRole('status', { name: 'Loading employees' })).toBeInTheDocument();
      expect(screen.queryByText('Employee 0')).not.toBeInTheDocument();
      expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Next page' })).toBeInTheDocument();
      // The range of the old view would be wrong for the new one.
      expect(screen.queryByText('1–10 of 40')).not.toBeInTheDocument();
      expect(button).toHaveFocus();
    },
  );
});

describe('people states', () => {
  it('echoes the active search and filters when nobody matches', async () => {
    api.list({ items: [], total: 0 });

    renderApp(
      '/people?search=smith&country=DE&jobTitle=QA+Engineer&department=Engineering' +
        '&position=above&outliersOnly=true',
    );

    expect(await screen.findByText('No employees match these filters')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Country: Germany · Job title: QA Engineer · Department: Engineering · ' +
          'Pay position: Above median · Outliers only · "smith"',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('removes search, filters and page on "Clear filters", and keeps the sort', async () => {
    api.answer('/api/employees', (query) =>
      Response.json(
        employeePage(query.has('search') ? { items: [], total: 0 } : { items: tenEmployees() }),
      ),
    );
    const user = renderApp(
      '/people?search=smith&country=DE&outliersOnly=true&sort=salary&order=desc',
    );

    await user.click(await screen.findByRole('button', { name: 'Clear filters' }));

    expect(address()).toHaveTextContent(/\/people\?sort=salary&order=desc$/);
    expect(await screen.findByText('Employee 0')).toBeInTheDocument();
  });

  it('says the employees could not be loaded, in place of the table', async () => {
    api.answer('/api/employees', () => new Response('Boom', { status: 500 }));

    renderApp();

    const banner = await screen.findByRole('alert');
    expect(banner).toHaveTextContent('Could not load employees');
    expect(banner).toHaveTextContent('The server did not respond. Your filters are kept.');
    expect(within(banner).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(api.requestsTo('/api/employees')).toHaveLength(1);
  });

  it('requests the same list again on "Try again"', async () => {
    api.answer('/api/employees', () => new Response('Boom', { status: 500 }));
    const user = renderApp('/people?country=IN&sort=salary');
    const tryAgain = await screen.findByRole('button', { name: 'Try again' });
    api.list({});

    await user.click(tryAgain);

    expect(await screen.findByText('Asha Rao')).toBeInTheDocument();
    expect(api.requestsTo('/api/employees')).toEqual([
      '/api/employees?country=IN&sort=salary',
      '/api/employees?country=IN&sort=salary',
    ]);
  });
});

describe('people search', () => {
  // The search waits for the typing to pause, so these tests move the clock themselves.
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const searches = () =>
    api.requestsTo('/api/employees').filter((request) => request.includes('search='));
  const searchBox = () => screen.getByRole('searchbox', { name: 'Search employees' });
  const type = (text: string) => fireEvent.change(searchBox(), { target: { value: text } });
  const wait = (milliseconds: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(milliseconds);
    });

  it('searches once, 300 ms after the last key, without a history entry per search', async () => {
    renderApp('/pay-bands', '/people');

    type('r');
    await wait(200);
    type('ra');
    await wait(200);
    type('rao');
    await wait(299);
    expect(searches()).toEqual([]);

    await wait(1);
    expect(searches()).toEqual(['/api/employees?search=rao']);
    expect(address()).toHaveTextContent('/people?search=rao');

    fireEvent.click(screen.getByRole('button', { name: 'Browser back' }));
    expect(address()).toHaveTextContent('/pay-bands');
  });

  it('starts a new search at page 1', async () => {
    api.list({ items: tenEmployees(), page: 3, total: 40 });
    renderApp('/people?country=IN&page=3');

    type('rao');
    await wait(300);

    expect(address()).toHaveTextContent(/search=rao&country=IN$/);
  });

  it('fills the search box from the URL, also while the list is loading', () => {
    api.answer('/api/employees', () => new Promise(() => {}));

    renderApp('/people?search=rao');

    expect(searchBox()).toHaveValue('rao');
    expect(searchBox()).toBeEnabled();
  });

  it('updates the search box when the browser goes back', async () => {
    renderApp('/people', '/people?search=rao');

    fireEvent.click(screen.getByRole('button', { name: 'Browser back' }));

    expect(searchBox()).toHaveValue('');
    // The old text must not be searched again.
    await wait(1000);
    expect(address()).toHaveTextContent(/\/people$/);
  });

  it('keeps a typed space after searching without it', async () => {
    renderApp();

    type('asha ');
    await wait(300);

    expect(address()).toHaveTextContent('/people?search=asha');
    expect(searchBox()).toHaveValue('asha ');
  });

  it('keeps a filter applied while the search is still waiting', async () => {
    renderApp();
    type('rao');
    fireEvent.click(screen.getByRole('button', { name: /^Pay position/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Outliers only' }));
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(address()).toHaveTextContent('/people?outliersOnly=true');

    await wait(300);

    expect(address()).toHaveTextContent('/people?search=rao&outliersOnly=true');
  });

  it('keeps the page of a link with spaces around its search', async () => {
    api.list({ items: tenEmployees(), page: 3, total: 40 });
    renderApp('/people?search=rao%20&page=3');

    await wait(1000);

    expect(address()).toHaveTextContent('page=3');
    // The page asked for, then the next one in the background.
    expect(searches()).toEqual([
      '/api/employees?search=rao&page=3',
      '/api/employees?search=rao&page=4',
    ]);
  });
});

describe('people filters', () => {
  const optionNames = () =>
    within(screen.getByRole('dialog'))
      .getAllByRole('checkbox')
      .map((box) => box.closest('label')!.textContent);

  it('lists every country by name with its count', async () => {
    const user = renderApp();

    await user.click(screen.getByRole('button', { name: /^Country/ }));

    expect(await screen.findByRole('dialog', { name: 'Filter by country' })).toBeInTheDocument();
    await waitFor(() =>
      expect(optionNames()).toEqual([
        'India4,120',
        'United States2,310',
        'United Kingdom1,180',
        'Germany960',
        'Canada820',
        'Singapore610',
      ]),
    );
  });

  it('asks for the counts under the active search and filters', async () => {
    renderApp('/people?search=rao&country=IN&outliersOnly=true&sort=salary&order=desc&page=2');

    await waitFor(() =>
      expect(api.requestsTo('/api/employees/filter-options')).toContain(
        '/api/employees/filter-options?search=rao&country=IN&outliersOnly=true',
      ),
    );
  });

  it('narrows the options with the menu search without losing ticks', async () => {
    const user = renderApp();
    await user.click(screen.getByRole('button', { name: /^Country/ }));
    await user.click(await screen.findByRole('checkbox', { name: /India/ }));
    const search = screen.getByRole('searchbox', { name: 'Search countries' });

    await user.type(search, 'united');

    expect(optionNames()).toEqual(['United States2,310', 'United Kingdom1,180']);

    await user.clear(search);

    expect(screen.getByRole('checkbox', { name: /India/ })).toBeChecked();
  });

  it('shows on its button how many people the ticks would list', async () => {
    const user = renderApp();
    await user.click(screen.getByRole('button', { name: /^Country/ }));

    expect(await screen.findByRole('button', { name: 'Show 10,000 people' })).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /India/ }));
    await user.click(screen.getByRole('checkbox', { name: /Germany/ }));

    expect(screen.getByRole('button', { name: 'Show 5,080 people' })).toBeInTheDocument();
  });

  it('applies the ticks to the URL, goes to page 1 and closes', async () => {
    api.list({ items: tenEmployees(), page: 3, total: 40 });
    const user = renderApp('/people?sort=salary&page=3');
    await user.click(screen.getByRole('button', { name: /^Country/ }));
    await user.click(await screen.findByRole('checkbox', { name: /United States/ }));
    await user.click(screen.getByRole('checkbox', { name: /India/ }));

    await user.click(screen.getByRole('button', { name: /^Show/ }));

    expect(address()).toHaveTextContent(/\/people\?country=IN&country=US&sort=salary$/);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('changes nothing when the menu is closed without applying', async () => {
    const user = renderApp('/people?country=IN&page=1');
    await user.click(screen.getByRole('button', { name: /^Country/ }));
    await user.click(await screen.findByRole('checkbox', { name: /Germany/ }));

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(address()).toHaveTextContent('/people?country=IN&page=1');
    await user.click(screen.getByRole('button', { name: /^Country/ }));
    expect(await screen.findByRole('checkbox', { name: /Germany/ })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: /India/ })).toBeChecked();
  });

  it('removes only its own filter after "Clear" and applying', async () => {
    const user = renderApp('/people?search=rao&country=IN&country=US&department=Sales');
    await user.click(screen.getByRole('button', { name: /^Country/ }));
    await screen.findByRole('checkbox', { name: /India/ });

    await user.click(screen.getByRole('button', { name: 'Clear' }));

    expect(screen.getByRole('checkbox', { name: /India/ })).not.toBeChecked();
    expect(address()).toHaveTextContent('country=IN');
    await user.click(screen.getByRole('button', { name: /^Show/ }));
    expect(address()).toHaveTextContent(/\/people\?search=rao&department=Sales$/);
  });

  it.each([
    ['Job title', 'QA Engineer', 'jobTitle=QA+Engineer'],
    ['Department', 'Sales', 'department=Sales'],
  ])('applies the %s menu to the URL', async (menu, option, query) => {
    const user = renderApp();
    await user.click(screen.getByRole('button', { name: new RegExp(`^${menu}`) }));
    await user.click(await screen.findByRole('checkbox', { name: new RegExp(`^${option}`) }));

    await user.click(screen.getByRole('button', { name: /^Show/ }));

    expect(address()).toHaveTextContent(`/people?${query}`);
  });

  it('applies pay positions with "Apply", without counts', async () => {
    const user = renderApp();
    await user.click(screen.getByRole('button', { name: /^Pay position/ }));
    const menu = screen.getByRole('dialog', { name: 'Filter by pay position' });

    expect(optionNames().slice(0, 3)).toEqual(['Above median', 'At median', 'Below median']);
    expect(within(menu).queryByRole('searchbox')).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Below median' }));
    await user.click(screen.getByRole('checkbox', { name: 'Above median' }));
    await user.click(within(menu).getByRole('button', { name: 'Apply' }));

    expect(address()).toHaveTextContent('/people?position=above&position=below');
  });

  it('turns "Outliers only" on and off from the Pay position menu, counted on the pill', async () => {
    const user = renderApp('/people?position=above');
    const pill = () => screen.getByRole('button', { name: /^Pay position/ });

    await user.click(pill());
    await user.click(screen.getByRole('checkbox', { name: 'Outliers only' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(address()).toHaveTextContent('/people?position=above&outliersOnly=true');
    expect(pill()).toHaveAccessibleName('Pay position 2 selected');

    await user.click(pill());
    expect(screen.getByRole('checkbox', { name: 'Outliers only' })).toBeChecked();
    await user.click(screen.getByRole('checkbox', { name: 'Outliers only' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(address()).toHaveTextContent(/\/people\?position=above$/);
  });

  it('shows on each pill how many of its options are selected', () => {
    renderApp('/people?country=IN&country=US&department=Sales');

    expect(screen.getByRole('button', { name: /^Country/ })).toHaveAccessibleName(
      'Country 2 selected',
    );
    expect(screen.getByRole('button', { name: /^Department/ })).toHaveAccessibleName(
      'Department 1 selected',
    );
    expect(screen.getByRole('button', { name: /^Job title/ })).toHaveAccessibleName('Job title');
  });

  it('says in the menu that the options could not be loaded, and keeps the table', async () => {
    api.answer('/api/employees/filter-options', () => new Response('Boom', { status: 500 }));
    const user = renderApp();

    await user.click(screen.getByRole('button', { name: /^Country/ }));

    const menu = screen.getByRole('dialog', { name: 'Filter by country' });
    const banner = await within(menu).findByRole('alert');
    expect(banner).toHaveTextContent('Could not load the options.');
    expect(screen.getByRole('table', { hidden: true })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /^Headcount by country/ })).not.toBeInTheDocument();

    api.answer('/api/employees/filter-options', () => Response.json(filterOptions));
    await user.click(within(banner).getByRole('button', { name: 'Try again' }));

    expect(await within(menu).findByRole('checkbox', { name: /India/ })).toBeInTheDocument();
  });

  it('shows skeleton rows in the menu while the options are loading', async () => {
    api.answer('/api/employees/filter-options', () => new Promise(() => {}));
    const user = renderApp();

    await user.click(screen.getByRole('button', { name: /^Country/ }));

    expect(screen.getByRole('status', { name: 'Loading options' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Apply' })).toBeInTheDocument();
  });
});

describe('headcount bar', () => {
  const bar = () => screen.findByRole('img', { name: /^Headcount by country/ });

  it('shows the share of each country, all of them in its label, beside a Pay bands link', async () => {
    renderApp();

    expect(await bar()).toHaveAccessibleName(
      'Headcount by country: India 41%, United States 23%, United Kingdom 12%, Germany 10%, ' +
        'Canada 8%, Singapore 6%',
    );
    expect((await bar()).textContent).toBe('India41%United States23%UK12%Germany10%Canada8%SG6%');
    expect(screen.getByRole('link', { name: 'Pay bands ↗' })).toHaveAttribute('href', '/pay-bands');
  });

  it('has no segment for a country with no employees', async () => {
    api.answer('/api/employees/filter-options', () =>
      Response.json({
        ...filterOptions,
        countries: [
          { value: 'IN', count: 3 },
          { value: 'US', count: 0 },
          { value: 'DE', count: 1 },
        ],
      }),
    );

    renderApp();

    expect(await bar()).toHaveAccessibleName('Headcount by country: India 75%, Germany 25%');
    expect((await bar()).textContent).toBe('India75%Germany25%');
  });

  it('asks for filter options without parameters, whatever the view filters', async () => {
    renderApp('/people?search=rao&country=IN');

    await waitFor(() =>
      expect(api.requestsTo('/api/employees/filter-options')).toContain(
        '/api/employees/filter-options',
      ),
    );
  });
});

describe('export', () => {
  it('links to the CSV of the current search, filters and sort, without a page', () => {
    renderApp('/people?search=rao&country=IN&outliersOnly=true&sort=salary&order=desc&page=2');

    expect(screen.getByRole('link', { name: 'Export' })).toHaveAttribute(
      'href',
      'http://api.test/api/employees/export?search=rao&country=IN&outliersOnly=true&sort=salary&order=desc',
    );
  });
});

describe('mobile', () => {
  // Answers the one media query the app asks: is the screen narrower than 640px?
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(width < 640px)',
      addEventListener() {},
      removeEventListener() {},
    }));
  });

  it('lists each employee with name, job title and vs median instead of the table', async () => {
    renderApp();

    const list = await screen.findByRole('list', { name: 'Employees' });

    expect(within(list).getByRole('listitem').textContent).toBe('ARAsha RaoSoftware Engineer+8%');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows Export as an icon that keeps its name', () => {
    renderApp();

    expect(screen.getByRole('link', { name: 'Export' })).toHaveTextContent(/^$/);
  });
});
