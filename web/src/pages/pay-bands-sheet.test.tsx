import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi, payBands, payGroupDetail } from '../test/fake-api';
import { renderApp } from '../test/render-app';

let api: ReturnType<typeof fakeApi>;

beforeEach(() => {
  api = fakeApi();
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(width < 640px)',
    addEventListener() {},
    removeEventListener() {},
  }));
});

const outlier = (index: number) => ({
  id: `22222222-0000-4000-8000-00000000000${index}`,
  code: `EMP-0010${index}`,
  fullName: `Outlier ${index + 1} with a rather long full name to shorten`,
  salary: { amount: 3_000_000 - index * 10_000, currency: 'INR' },
  vsMedianPercent: 70,
  payPosition: 'above',
});

function answerGroup(outliers: unknown[]) {
  api.answer('/api/pay-bands/group', (query) => {
    const group = payBands().groups.find(
      (found) => found.country === query.get('country') && found.jobTitle === query.get('jobTitle'),
    )!;
    return Response.json(payGroupDetail(group, outliers));
  });
}

const sheet = async () =>
  within(await screen.findByRole('dialog', { name: 'Software Engineer · India' }));

describe('the country card on a phone', () => {
  it('shows the median large, then the other figures as tiles', async () => {
    renderApp('/pay-bands');

    const card = within(await screen.findByRole('region', { name: 'India figures' }));

    expect(within(card.getByTestId('country-median')).getByText('INR 15,00,000')).toBeVisible();
    expect(card.getAllByTestId('country-tile')).toHaveLength(5);
  });

  it('puts a legend above the role rows', async () => {
    renderApp('/pay-bands');

    const legend = await screen.findByTestId('role-legend');

    expect(legend).toHaveTextContent('Median');
    expect(legend).toHaveTextContent('middle 50%');
    expect(legend).toHaveTextContent('outliers');
  });
});

describe('the sheet of a group on a phone', () => {
  it('shows the median large and the four figures in two rows of two', async () => {
    renderApp('/pay-bands?country=IN&jobTitle=Software%20Engineer');

    const dialog = await sheet();

    expect(await dialog.findByTestId('group-median')).toHaveTextContent('17,00,000INR median');
    expect(dialog.getByRole('heading', { name: 'Software Engineer' })).toBeInTheDocument();
    const figures = within(dialog.getByTestId('group-figures'));
    // Small capitals above each figure, as drawn.
    expect(figures.getAllByRole('term')[0]).toHaveClass('uppercase');
    expect(figures.getAllByRole('term').map((term) => term.textContent)).toEqual([
      'Minimum',
      'Maximum',
      '25th percentile',
      '75th percentile',
    ]);
  });

  it('draws the plot with a legend', async () => {
    renderApp('/pay-bands?country=IN&jobTitle=Software%20Engineer');

    const dialog = await sheet();

    const legend = await dialog.findByTestId('plot-legend');
    for (const word of ['Above', 'Below', 'Middle 50%']) {
      expect(legend).toHaveTextContent(word);
    }
  });

  it('has one lime link that shows the people, and no other ↗', async () => {
    renderApp('/pay-bands?country=IN&jobTitle=Software%20Engineer');

    const dialog = await sheet();

    const link = await dialog.findByRole('link', { name: 'Show 1,240 people ↗' });
    expect(link).toHaveAttribute('href', '/people?country=IN&jobTitle=Software+Engineer');
    expect(link).toHaveClass('bg-lime');
    expect(dialog.getAllByRole('link', { name: /↗/ })).toHaveLength(1);
    expect(dialog.queryByRole('link', { name: 'View these outliers' })).not.toBeInTheDocument();
  });

  it('lists the outliers plainly: five rows and a link to all of them in People', async () => {
    answerGroup(Array.from({ length: 7 }, (_, index) => outlier(index)));
    renderApp('/pay-bands?country=IN&jobTitle=Software%20Engineer');

    const dialog = await sheet();

    expect(await dialog.findAllByRole('listitem')).toHaveLength(5);
    expect(dialog.queryByRole('complementary', { name: 'Outliers' })).not.toBeInTheDocument();
    expect(dialog.getByRole('link', { name: 'See all 7 outliers in People' })).toHaveAttribute(
      'href',
      '/people?country=IN&jobTitle=Software+Engineer&outliersOnly=true',
    );
  });

  it('never wraps a salary and shortens a long name', async () => {
    answerGroup([outlier(0)]);
    renderApp('/pay-bands?country=IN&jobTitle=Software%20Engineer');

    const dialog = await sheet();
    const item = await dialog.findByRole('listitem');

    expect(within(item).getByText('INR 30,00,000')).toHaveClass('whitespace-nowrap', 'shrink-0');
    expect(within(item).getByRole('link', { name: /^Outlier 1/ })).toHaveClass('truncate');
  });

  it('closes with the X only, with no Close button at the bottom', async () => {
    renderApp('/pay-bands?country=IN&jobTitle=Software%20Engineer');

    const dialog = await sheet();

    expect(dialog.getAllByRole('button', { name: 'Close' })).toHaveLength(1);
  });
});
