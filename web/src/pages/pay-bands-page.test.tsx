import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi, payBands } from '../test/fake-api';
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
    expect(screen.getByText(/Each column has its own scale/)).toBeInTheDocument();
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
