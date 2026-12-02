import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi, payBands, payGroupDetail, referenceData } from '../test/fake-api';
import { renderApp } from '../test/render-app';

let api: ReturnType<typeof fakeApi>;

beforeEach(() => {
  api = fakeApi();
});

const address = () => screen.getByLabelText('Current address');
const matrix = async () => within(await screen.findByRole('region', { name: 'Pay band matrix' }));
const tile = async (name: RegExp) => (await matrix()).findByRole('button', { name });

describe('data', () => {
  it('requests the pay bands once and the group of the selected tile', async () => {
    renderApp('/pay-bands');

    await tile(/^Software Engineer in India/);
    await waitFor(() => expect(api.requestsTo('/api/pay-bands/group')).toHaveLength(1));

    expect(api.requestsTo('/api/pay-bands')).toEqual(['/api/pay-bands']);
    expect(api.requestsTo('/api/pay-bands/group')).toEqual([
      '/api/pay-bands/group?country=IN&jobTitle=Software+Engineer',
    ]);
  });

  it('selects the tile of the largest group when the URL names none', async () => {
    renderApp('/pay-bands');

    expect(await tile(/^Software Engineer in India/)).toHaveAttribute('aria-pressed', 'true');
    expect(address()).toHaveTextContent('/pay-bands');
    expect(address()).not.toHaveTextContent('country');
  });

  it('breaks a tie with the first tile of the matrix, row by row', async () => {
    const bands = payBands();
    api.answer('/api/pay-bands', () =>
      Response.json({
        ...bands,
        groups: [
          // The QA row comes after Senior Software Engineer, though India is listed first.
          { ...bands.groups[0], jobTitle: 'QA Engineer', headcount: 50 },
          {
            ...bands.groups[0],
            country: 'US',
            jobTitle: 'Senior Software Engineer',
            headcount: 50,
          },
        ],
      }),
    );

    renderApp('/pay-bands');

    expect(await tile(/^Senior Software Engineer in United States/)).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

describe('matrix', () => {
  it('shows the title, the explanation and the size of the matrix', async () => {
    renderApp('/pay-bands');

    expect(screen.getByRole('heading', { name: 'Pay bands', level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/Each country has its own scale/)).toBeInTheDocument();
    expect(await screen.findByText('8 roles × 6 countries')).toBeInTheDocument();
  });

  it('has a column per country with its currency and a row per job title with its department', async () => {
    renderApp('/pay-bands');

    const grid = await matrix();
    await grid.findByText('Software Engineer');

    for (const [country, currency] of [
      ['India', 'INR'],
      ['United States', 'USD'],
      ['United Kingdom', 'GBP'],
      ['Germany', 'EUR'],
      ['Canada', 'CAD'],
      ['Singapore', 'SGD'],
    ]) {
      expect(grid.getByText(country)).toBeInTheDocument();
      expect(grid.getByText(currency)).toBeInTheDocument();
    }
    expect(grid.getByText('HR Business Partner')).toBeInTheDocument();
    expect(grid.getAllByText('Engineering')).toHaveLength(4);
    expect(grid.getByText('People')).toBeInTheDocument();
  });

  it('shows the compact median, the headcount and a band from P25 to P75 with a median tick on a tile', async () => {
    renderApp('/pay-bands');

    const software = within(await tile(/^Software Engineer in India/));

    expect(software.getByText('17.0L')).toBeInTheDocument();
    expect(software.getByText('1,240 people')).toBeInTheDocument();
    expect(software.getByTestId('band-box')).toBeInTheDocument();
    expect(software.getByTestId('band-tick')).toBeInTheDocument();
  });

  it('shows the number of outliers in a pill, and no pill when there are none', async () => {
    renderApp('/pay-bands');

    expect(within(await tile(/^Software Engineer in India/)).getByText('12')).toBeInTheDocument();
    const qa = within(await tile(/^QA Engineer in United States/));
    expect(qa.queryByTestId('outlier-pill')).not.toBeInTheDocument();
  });

  it('gives each tile an accessible name with the full median, headcount and outliers (DP3)', async () => {
    renderApp('/pay-bands');

    expect(
      await tile(/^Software Engineer in India: median INR 17,00,000, 1,240 people, 12 outliers$/),
    ).toBeInTheDocument();
  });

  it('shows a group of fewer than 5 with its median, "band needs 5" and a dashed band (P6)', async () => {
    renderApp('/pay-bands');

    const small = within(await tile(/^Software Engineer in United States/));

    expect(small.getByText('135k')).toBeInTheDocument();
    expect(small.getByText('3 people · band needs 5')).toBeInTheDocument();
    expect(small.getByTestId('band-dashed')).toBeInTheDocument();
    expect(small.queryByTestId('band-box')).not.toBeInTheDocument();
  });

  it('shows a dimmed "No one" cell that cannot be chosen', async () => {
    renderApp('/pay-bands');

    const grid = await matrix();
    await tile(/^Software Engineer in India/);

    expect(grid.getAllByText('No one').length).toBeGreaterThan(0);
    expect(
      grid.queryByRole('button', { name: /^Engineering Manager in United States/ }),
    ).not.toBeInTheDocument();
  });

  it('draws each column on its own scale', async () => {
    renderApp('/pay-bands');

    // The US column tops out at its highest whisker or median (135,000, a small group's median),
    // plus 6%, so a 98,000 median sits at 98,000 / 143,100.
    const small = within(await tile(/^QA Engineer in United States/));
    const sameSalaryInIndia = within(await tile(/^Software Engineer in India/));

    expect(parseFloat(small.getByTestId('band-tick').style.left)).toBeCloseTo(
      (98_000 / (135_000 * 1.06)) * 100,
      1,
    );
    expect(sameSalaryInIndia.getByTestId('band-tick').style.left).not.toBe(
      small.getByTestId('band-tick').style.left,
    );
  });

  it('marks the chosen tile, puts it in the URL and loads its group', async () => {
    const user = renderApp('/pay-bands');

    const qa = await tile(/^QA Engineer in United States/);
    await user.click(qa);

    expect(qa).toHaveAttribute('aria-pressed', 'true');
    expect(address()).toHaveTextContent('/pay-bands?country=US&jobTitle=QA+Engineer');
    await waitFor(() =>
      expect(api.requestsTo('/api/pay-bands/group')).toContain(
        '/api/pay-bands/group?country=US&jobTitle=QA+Engineer',
      ),
    );
  });

  it('selects the tile named in the URL', async () => {
    renderApp('/pay-bands?country=US&jobTitle=QA%20Engineer');

    expect(await tile(/^QA Engineer in United States/)).toHaveAttribute('aria-pressed', 'true');
    expect(await tile(/^Software Engineer in India/)).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('country figures', () => {
  const figures = async () => within(await screen.findByRole('region', { name: 'By country' }));
  const row = async (country: string) =>
    within((await figures()).getByRole('row', { name: new RegExp(`^${country}`) }));

  it('has a row per country with headcount, total payroll, minimum, average, median and maximum, each amount with its code (P7, DP2)', async () => {
    renderApp('/pay-bands');

    const india = await row('India');

    expect(india.getByText('4,120')).toBeInTheDocument();
    expect(india.getByText('INR 7,00,00,00,000')).toBeInTheDocument();
    expect(india.getByText('INR 3,00,000')).toBeInTheDocument();
    expect(india.getByText('INR 17,00,000')).toBeInTheDocument();
    expect(india.getByText('INR 15,00,000')).toBeInTheDocument();
    expect(india.getByText('INR 90,00,000')).toBeInTheDocument();
    const headers = (await figures()).getAllByRole('columnheader').map((cell) => cell.textContent);
    expect(headers).toEqual([
      'Country',
      'People',
      'Total payroll',
      'Minimum',
      'Average',
      'Median',
      'Maximum',
    ]);
  });

  it('groups INR amounts the Indian way and other currencies the standard way (DP1)', async () => {
    renderApp('/pay-bands');

    expect((await row('India')).getByText('INR 17,00,000')).toBeInTheDocument();
    expect((await row('United States')).getByText('USD 135,000')).toBeInTheDocument();
  });

  it('shows a total above the 32-bit integer limit in full', async () => {
    renderApp('/pay-bands');

    // 7,000,000,000 is more than 2,147,483,647.
    expect((await row('India')).getByText('INR 7,00,00,00,000')).toBeInTheDocument();
  });

  it('has no row for a country with no employees', async () => {
    renderApp('/pay-bands');

    const table = await figures();

    expect(table.queryByRole('row', { name: /Germany/ })).not.toBeInTheDocument();
    // The header and the two countries of the answer.
    expect(table.getAllByRole('row')).toHaveLength(3);
  });

  it('adds and compares nothing across countries (S6)', async () => {
    renderApp('/pay-bands');

    const table = await figures();

    expect(table.queryByRole('row', { name: /^(Total|All)/ })).not.toBeInTheDocument();
    expect(table.getAllByRole('row')).toHaveLength(3);
  });
});

// Who is outside the band of India's Software Engineers: one far above, one far below.
const outliers = [
  {
    id: '11111111-0000-4000-8000-000000000001',
    code: 'EMP-00007',
    fullName: 'Rohan Kapoor',
    salary: { amount: 3_060_000, currency: 'INR' },
    vsMedianPercent: 80,
    payPosition: 'above',
  },
  {
    id: '11111111-0000-4000-8000-000000000002',
    code: 'EMP-00008',
    fullName: 'Sneha Reddy',
    salary: { amount: 900_000, currency: 'INR' },
    vsMedianPercent: -47.1,
    payPosition: 'below',
  },
];

function answerGroup(api: ReturnType<typeof fakeApi>, list: unknown[] = outliers) {
  api.answer('/api/pay-bands/group', (query) => {
    const group = payBands().groups.find(
      (found) => found.country === query.get('country') && found.jobTitle === query.get('jobTitle'),
    )!;
    return Response.json(payGroupDetail(group, list));
  });
}

describe('drill-down', () => {
  const drillDown = (name = 'Software Engineer · India') =>
    screen.findByRole('complementary', { name });

  it('shows the group, its median in lime and its range', async () => {
    renderApp('/pay-bands');

    const card = within(await drillDown());

    expect(await card.findByText('1,240 people · gross annual, INR')).toBeInTheDocument();
    expect(card.getByText('17,00,000')).toBeInTheDocument();
    expect(card.getByText('median')).toBeInTheDocument();
    expect(card.getByText('INR 9,00,000')).toBeInTheDocument();
    expect(card.getByText('INR 14,60,000')).toBeInTheDocument();
    expect(card.getByText('INR 19,40,000')).toBeInTheDocument();
    expect(card.getByText('INR 30,60,000')).toBeInTheDocument();
    for (const name of ['Minimum', '25th percentile', '75th percentile', 'Maximum']) {
      expect(card.getByText(name)).toBeInTheDocument();
    }
  });

  it('draws the box, the median tick, the whiskers and a dot per outlier from the API values', async () => {
    answerGroup(api);
    renderApp('/pay-bands');

    const card = within(await drillDown());
    // The scale runs from 4% of the range below the minimum to 4% above the maximum.
    const padding = (3_060_000 - 900_000) * 0.04;
    const low = 900_000 - padding;
    const span = 3_060_000 + padding - low;
    const at = (amount: number) => ((amount - low) / span) * 100;
    const left = (id: string, index = 0) => parseFloat(card.getAllByTestId(id)[index]!.style.left);
    const width = (id: string) => parseFloat(card.getByTestId(id).style.width);

    expect(await card.findByTestId('plot-box')).toBeInTheDocument();
    expect(left('plot-box')).toBeCloseTo(at(1_460_000), 1);
    expect(width('plot-box')).toBeCloseTo(at(1_940_000) - at(1_460_000), 1);
    expect(left('plot-median')).toBeCloseTo(at(1_700_000), 1);
    expect(left('plot-whisker')).toBeCloseTo(at(935_000), 1);
    expect(width('plot-whisker')).toBeCloseTo(at(2_900_000) - at(935_000), 1);
    const dots = card.getAllByTestId('plot-outlier');
    expect(dots).toHaveLength(2);
    expect(dots.map((dot) => dot.dataset.position)).toEqual(['above', 'below']);
    expect(left('plot-outlier', 0)).toBeCloseTo(at(3_060_000), 1);
    expect(left('plot-outlier', 1)).toBeCloseTo(at(900_000), 1);
  });

  it('names the plot with its currency and median, and labels an axis of five compact amounts that does not start at 0 (DP3)', async () => {
    renderApp('/pay-bands');

    const card = within(await drillDown());

    expect(
      await card.findByRole('img', {
        name: /^Box plot of gross salary in INR: median INR 17,00,000/,
      }),
    ).toBeInTheDocument();
    for (const label of ['8.1L', '14.0L', '19.8L', '25.6L', '31.5L']) {
      expect(card.getByText(label)).toBeInTheDocument();
    }
  });

  it('shows the median, minimum and maximum of a group of fewer than 5 and "Too few people for a range" (P6)', async () => {
    renderApp('/pay-bands?country=US&jobTitle=Software%20Engineer');

    const card = within(await drillDown('Software Engineer · United States'));

    expect(await card.findByText('Too few people for a range')).toBeInTheDocument();
    expect(card.getByText('135,000')).toBeInTheDocument();
    expect(card.getByText('USD 120,000')).toBeInTheDocument();
    expect(card.getByText('USD 150,000')).toBeInTheDocument();
    expect(card.queryByRole('img')).not.toBeInTheDocument();
  });

  it('links to the people of the group', async () => {
    renderApp('/pay-bands');

    await drillDown();

    // The button sits in the notch, next to the card and not inside it.
    expect(screen.getByRole('link', { name: 'View these people' })).toHaveAttribute(
      'href',
      '/people?country=IN&jobTitle=Software+Engineer',
    );
  });

  it('shows a skeleton while the group loads', async () => {
    api.answer('/api/pay-bands/group', () => new Promise<Response>(() => {}));

    renderApp('/pay-bands');

    expect(await within(await drillDown()).findByTestId('group-skeleton')).toBeInTheDocument();
  });

  it('says the group could not load, keeps the matrix, and asks again on "Try again"', async () => {
    api.answer('/api/pay-bands/group', () => new Response('{}', { status: 500 }));
    const user = renderApp('/pay-bands');

    const card = within(await drillDown());
    expect(await card.findByText('Could not load this group')).toBeInTheDocument();
    expect(await tile(/^Software Engineer in India/)).toBeInTheDocument();

    answerGroup(api);
    await user.click(card.getByRole('button', { name: 'Try again' }));

    expect(await card.findByText('1,240 people · gross annual, INR')).toBeInTheDocument();
    expect(api.requestsTo('/api/pay-bands/group')).toHaveLength(2);
  });

  it('says the group has no one in it on a 404, and refreshes the matrix', async () => {
    api.answer('/api/pay-bands/group', () => new Response('{}', { status: 404 }));

    renderApp('/pay-bands');

    expect(
      await within(await drillDown()).findByText('This group has no one in it'),
    ).toBeInTheDocument();
    await waitFor(() => expect(api.requestsTo('/api/pay-bands')).toHaveLength(2));
  });
});

describe('outliers', () => {
  const card = async () => within(await screen.findByRole('complementary', { name: 'Outliers' }));

  it('shows the count and, for each outlier, initials, name, gross with its code and a delta pill', async () => {
    answerGroup(api);
    renderApp('/pay-bands');

    const list = await card();
    const [first, second] = await list.findAllByRole('listitem');
    const rohan = within(first!);

    expect(list.getByRole('heading', { name: 'Outliers' })).toBeInTheDocument();
    expect(list.getByText('2')).toBeInTheDocument();
    expect(rohan.getByText('RK')).toBeInTheDocument();
    expect(rohan.getByText('INR 30,60,000')).toBeInTheDocument();
    expect(rohan.getByText('+80%')).toBeInTheDocument();
    const sneha = within(second!);
    expect(sneha.getByText('INR 9,00,000')).toBeInTheDocument();
    expect(sneha.getByText('−47%')).toBeInTheDocument();
  });

  it('lists the outliers in the order of the API', async () => {
    answerGroup(api);
    renderApp('/pay-bands');

    const names = (await (await card()).findAllByRole('listitem')).map((item) => item.textContent);

    expect(names[0]).toContain('Rohan Kapoor');
    expect(names[1]).toContain('Sneha Reddy');
  });

  it("links a name to the employee's card in People", async () => {
    answerGroup(api);
    renderApp('/pay-bands');

    const link = await (await card()).findByRole('link', { name: 'Rohan Kapoor' });

    expect(link).toHaveAttribute('href', '/people?employee=11111111-0000-4000-8000-000000000001');
  });

  it('links the arrow to the people of the group, outliers only', async () => {
    answerGroup(api);
    renderApp('/pay-bands');

    await card();

    expect(screen.getByRole('link', { name: 'View these outliers' })).toHaveAttribute(
      'href',
      '/people?country=IN&jobTitle=Software+Engineer&outliersOnly=true',
    );
  });

  it('says there are no outliers in a group of 5 or more that has none', async () => {
    answerGroup(api, []);
    renderApp('/pay-bands');

    expect(await (await card()).findByText('No outliers in this group')).toBeInTheDocument();
  });

  it('says there are too few people to look for outliers in a group of fewer than 5 (P6)', async () => {
    renderApp('/pay-bands?country=US&jobTitle=Software%20Engineer');

    expect(
      await (await card()).findByText('Too few people to look for outliers'),
    ).toBeInTheDocument();
  });

  it('explains the rule and that an outlier is a prompt to review, not a verdict', async () => {
    renderApp('/pay-bands');

    expect(await (await card()).findByText(/1\.5 × IQR rule.*not a verdict/)).toBeInTheDocument();
  });

  it('shows a skeleton while the group loads', async () => {
    api.answer('/api/pay-bands/group', () => new Promise<Response>(() => {}));
    renderApp('/pay-bands');

    expect(await (await card()).findByTestId('outliers-skeleton')).toBeInTheDocument();
  });
});

describe('states', () => {
  it('shows skeletons while the matrix loads, under the title', async () => {
    api.answer('/api/pay-bands', () => new Promise<Response>(() => {}));

    renderApp('/pay-bands');

    expect(await screen.findByTestId('matrix-skeleton')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pay bands', level: 1 })).toBeInTheDocument();
  });

  it('says the pay bands could not load, and asks again on "Try again"', async () => {
    api.answer('/api/pay-bands', () => new Response('{}', { status: 500 }));
    const user = renderApp('/pay-bands');

    expect(await screen.findByText('Could not load pay bands')).toBeInTheDocument();
    expect(screen.getByText('The server did not respond.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'By country' })).not.toBeInTheDocument();

    api.answer('/api/pay-bands', () => Response.json(payBands()));
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await tile(/^Software Engineer in India/)).toBeInTheDocument();
    expect(api.requestsTo('/api/pay-bands')).toHaveLength(2);
  });

  it('says there are no employees yet, with a link to People, and shows no tiles', async () => {
    api.answer('/api/pay-bands', () => Response.json({ countries: [], groups: [] }));

    renderApp('/pay-bands');

    expect(await screen.findByText('No employees yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to People' })).toHaveAttribute('href', '/people');
    expect(screen.queryByRole('button', { name: /median/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'By country' })).not.toBeInTheDocument();
  });
});

describe('layout and access', () => {
  it('scrolls the matrix inside its card, never the page', async () => {
    renderApp('/pay-bands');

    const software = await tile(/^Software Engineer in India/);

    expect(software.closest('.overflow-x-auto')).toBeInTheDocument();
  });

  it('names the drill-down and outliers cards by their headings', async () => {
    renderApp('/pay-bands');

    const drillDown = await screen.findByRole('complementary', {
      name: 'Software Engineer · India',
    });
    const outliersCard = await screen.findByRole('complementary', { name: 'Outliers' });

    expect(
      within(drillDown).getByRole('heading', { name: 'Software Engineer · India' }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(within(outliersCard).getByRole('heading', { name: 'Outliers' })).toBeInTheDocument(),
    );
  });

  it('gives the arrow buttons names that say where they go', async () => {
    renderApp('/pay-bands');

    expect(await screen.findByRole('link', { name: 'View these people' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'View these outliers' })).toBeInTheDocument();
  });

  it('sends the shortcut to People with the search box focused', async () => {
    const user = renderApp('/pay-bands');
    await tile(/^Software Engineer in India/);

    await user.keyboard('{Control>}k{/Control}');

    expect(await screen.findByRole('searchbox')).toHaveFocus();
    expect(address()).toHaveTextContent('/people');
  });
});

describe('legend', () => {
  it('explains the band, the median line and the outlier pill above the matrix', async () => {
    renderApp('/pay-bands');

    const grid = await matrix();

    expect(grid.getByText('Middle 50% of pay · line is median')).toBeInTheDocument();
    expect(grid.getByText('outliers in tile')).toBeInTheDocument();
  });
});

describe('outlier rows', () => {
  const card = async () => within(await screen.findByRole('complementary', { name: 'Outliers' }));

  // More outliers than the card shows, each a little higher than the one before.
  const many = Array.from({ length: 7 }, (_, index) => ({
    id: `22222222-0000-4000-8000-00000000000${index}`,
    code: `EMP-0010${index}`,
    fullName: `Outlier ${index + 1}`,
    salary: { amount: 3_000_000 - index * 10_000, currency: 'INR' },
    vsMedianPercent: 70,
    payPosition: 'above',
  }));

  it('shows the first five of a longer list and a link to see them all in People', async () => {
    answerGroup(api, many);
    renderApp('/pay-bands');

    const list = await card();

    expect(await list.findAllByRole('listitem')).toHaveLength(5);
    expect(list.getByText('7')).toBeInTheDocument();
    expect(list.getByRole('link', { name: 'See all 7 in People' })).toHaveAttribute(
      'href',
      '/people?country=IN&jobTitle=Software+Engineer&outliersOnly=true',
    );
  });

  it('shows no "See all" link when the list fits', async () => {
    answerGroup(api);
    renderApp('/pay-bands');

    const list = await card();
    await list.findAllByRole('listitem');

    expect(list.queryByRole('link', { name: /^See all/ })).not.toBeInTheDocument();
  });

  it('marks each row with the dot colour of the plot, above or below', async () => {
    answerGroup(api);
    renderApp('/pay-bands');

    const rows = await (await card()).findAllByRole('listitem');

    expect(within(rows[0]!).getByTestId('outlier-dot')).toHaveAttribute('data-position', 'above');
    expect(within(rows[1]!).getByTestId('outlier-dot')).toHaveAttribute('data-position', 'below');
  });

  it('says how far above or below the median each salary is', async () => {
    answerGroup(api);
    renderApp('/pay-bands');

    const [first, second] = await (await card()).findAllByRole('listitem');

    // The group's median is INR 17,00,000.
    expect(within(first!).getByText('INR 13,60,000 above median')).toBeInTheDocument();
    expect(within(second!).getByText('INR 8,00,000 below median')).toBeInTheDocument();
  });
});

describe('review fixes', () => {
  const outliersCard = async () =>
    within(await screen.findByRole('complementary', { name: 'Outliers' }));

  it('shows no outlier count for a group of fewer than 5, because 0 would say there are none (P6)', async () => {
    renderApp('/pay-bands?country=US&jobTitle=Software%20Engineer');

    const card = await outliersCard();
    await card.findByText('Too few people to look for outliers');

    expect(card.queryByText('0')).not.toBeInTheDocument();
  });

  it('says nothing about the gap of an outlier at the median', async () => {
    answerGroup(api, [{ ...outliers[0], payPosition: 'at', vsMedianPercent: 1 }]);
    renderApp('/pay-bands');

    const card = await outliersCard();

    expect(await card.findByText('At median')).toBeInTheDocument();
    expect(card.queryByText(/INR .* (above|below) median/)).not.toBeInTheDocument();
  });

  it('asks again only for the reference data when only it failed', async () => {
    api.answer('/api/reference-data', () => new Response('{}', { status: 500 }));
    const user = renderApp('/pay-bands');

    expect(await screen.findByText('Could not load pay bands')).toBeInTheDocument();

    api.answer('/api/reference-data', () => Response.json(referenceData));
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await tile(/^Software Engineer in India/)).toBeInTheDocument();
    expect(api.requestsTo('/api/reference-data')).toHaveLength(2);
    expect(api.requestsTo('/api/pay-bands')).toHaveLength(1);
  });
});
