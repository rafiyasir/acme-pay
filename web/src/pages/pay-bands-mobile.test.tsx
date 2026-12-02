import { fireEvent, screen, waitFor, within } from '@testing-library/react';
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

const address = () => screen.getByLabelText('Current address');
const row = (name: RegExp) => screen.findByRole('button', { name });

describe('country tabs', () => {
  it('has a tab per country with its name and code, and the first country selected', async () => {
    renderApp('/pay-bands');

    const tabs = await screen.findAllByRole('tab');

    expect(tabs.map((tab) => tab.textContent)).toEqual([
      'India · INR',
      'United States · USD',
      'United Kingdom · GBP',
      'Germany · EUR',
      'Canada · CAD',
      'Singapore · SGD',
    ]);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
  });

  it('shows no matrix on a phone', async () => {
    renderApp('/pay-bands');

    await screen.findAllByRole('tab');

    expect(screen.queryByRole('region', { name: 'Pay band matrix' })).not.toBeInTheDocument();
  });

  it('scrolls the tab list inside itself, never the page', async () => {
    renderApp('/pay-bands');

    expect(await screen.findByRole('tablist', { name: 'Country' })).toHaveClass('overflow-x-auto');
  });

  it("keeps the chosen country in the URL and shows that country's roles", async () => {
    const user = renderApp('/pay-bands');

    await user.click(await screen.findByRole('tab', { name: 'United States · USD' }));

    expect(address()).toHaveTextContent('/pay-bands?country=US');
    expect(screen.getByRole('tab', { name: 'United States · USD' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(await row(/^QA Engineer in United States/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /in India/ })).not.toBeInTheDocument();
  });

  it('moves between tabs with the arrow keys', async () => {
    const user = renderApp('/pay-bands');

    const india = await screen.findByRole('tab', { name: 'India · INR' });
    india.focus();
    await user.keyboard('{ArrowRight}');

    expect(screen.getByRole('tab', { name: 'United States · USD' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'United States · USD' })).toHaveFocus();
  });
});

describe('summary of the country', () => {
  it('shows headcount, total payroll, minimum, average, median and maximum above the roles', async () => {
    renderApp('/pay-bands');

    const summary = within(await screen.findByRole('region', { name: 'India figures' }));

    for (const [name, value] of [
      ['People', '4,120'],
      ['Total payroll', 'INR 7,00,00,00,000'],
      ['Minimum', 'INR 3,00,000'],
      ['Average', 'INR 17,00,000'],
      ['Median', 'INR 15,00,000'],
      ['Maximum', 'INR 90,00,000'],
    ]) {
      expect(summary.getByText(name)).toBeInTheDocument();
      expect(summary.getByText(value)).toBeInTheDocument();
    }
  });
});

describe('role rows', () => {
  it('shows the compact median, the headcount and the outlier count of each role', async () => {
    renderApp('/pay-bands');

    const software = within(await row(/^Software Engineer in India/));

    expect(software.getByText('17.0L')).toBeInTheDocument();
    expect(software.getByText('1,240 people')).toBeInTheDocument();
    expect(software.getByText('12 outliers')).toBeInTheDocument();
    expect(software.getByTestId('band-box')).toBeInTheDocument();
  });

  it('says "no outliers" for a group of 5 or more that has none', async () => {
    const user = renderApp('/pay-bands');

    await user.click(await screen.findByRole('tab', { name: 'United States · USD' }));

    expect(
      within(await row(/^QA Engineer in United States/)).getByText('no outliers'),
    ).toBeInTheDocument();
  });

  it('says "band needs 5" for a group of fewer than 5 (P6)', async () => {
    const user = renderApp('/pay-bands');

    await user.click(await screen.findByRole('tab', { name: 'United States · USD' }));

    const small = within(await row(/^Software Engineer in United States/));
    expect(small.getByText('3 people')).toBeInTheDocument();
    expect(small.getByText('band needs 5')).toBeInTheDocument();
  });
});

describe('the sheet of a role', () => {
  const sheet = (name = 'Software Engineer · India') => screen.findByRole('dialog', { name });

  it('opens on a row with the drill-down and the outliers, and puts the group in the URL', async () => {
    const user = renderApp('/pay-bands');

    await user.click(await row(/^Software Engineer in India/));

    const dialog = within(await sheet());
    expect(await dialog.findByText('1,240 people · gross annual, INR')).toBeInTheDocument();
    expect(dialog.getByRole('heading', { name: 'Outliers' })).toBeInTheDocument();
    expect(address()).toHaveTextContent('/pay-bands?country=IN&jobTitle=Software+Engineer');
    expect(api.requestsTo('/api/pay-bands/group')).toEqual([
      '/api/pay-bands/group?country=IN&jobTitle=Software+Engineer',
    ]);
  });

  it('opens from a URL that names the group', async () => {
    renderApp('/pay-bands?country=US&jobTitle=QA%20Engineer');

    expect(await sheet('QA Engineer · United States')).toBeInTheDocument();
  });

  it('links to the people of the group and to its outliers', async () => {
    api.answer('/api/pay-bands/group', (query) => {
      const group = payBands().groups.find(
        (found) =>
          found.country === query.get('country') && found.jobTitle === query.get('jobTitle'),
      )!;
      return Response.json(payGroupDetail(group));
    });
    renderApp('/pay-bands?country=IN&jobTitle=Software%20Engineer');

    const dialog = within(await sheet());

    expect(await dialog.findByRole('link', { name: 'View these people' })).toHaveAttribute(
      'href',
      '/people?country=IN&jobTitle=Software+Engineer',
    );
    expect(dialog.getByRole('link', { name: 'View these outliers' })).toHaveAttribute(
      'href',
      '/people?country=IN&jobTitle=Software+Engineer&outliersOnly=true',
    );
  });

  it('closes with Escape and keeps the tab', async () => {
    const user = renderApp('/pay-bands?country=US&jobTitle=QA%20Engineer');
    await sheet('QA Engineer · United States');

    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(address()).toHaveTextContent('/pay-bands?country=US');
    expect(address()).not.toHaveTextContent('jobTitle');
    expect(screen.getByRole('tab', { name: 'United States · USD' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('closes with the Close button and keeps the tab', async () => {
    const user = renderApp('/pay-bands?country=US&jobTitle=QA%20Engineer');
    const dialog = within(await sheet('QA Engineer · United States'));

    await user.click(dialog.getByRole('button', { name: 'Close' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(address()).not.toHaveTextContent('jobTitle');
  });

  it('closes with Back in the browser and keeps the tab', async () => {
    const user = renderApp('/pay-bands?country=IN');
    await user.click(await row(/^Software Engineer in India/));
    await sheet();

    // The open sheet hides the page from the pointer and from screen readers, so the test
    // presses the stand-in for the browser's button directly.
    fireEvent.click(screen.getByText('Browser back'));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(address()).toHaveTextContent('/pay-bands?country=IN');
    expect(screen.getByRole('tab', { name: 'India · INR' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });
});

describe('phone cases the first pass missed', () => {
  it('says no one works in a country without employees and keeps every role in the list', async () => {
    const user = renderApp('/pay-bands');

    await user.click(await screen.findByRole('tab', { name: 'Germany · EUR' }));

    expect(await screen.findByText('No one in Germany yet')).toBeInTheDocument();
    expect(screen.getAllByText('No one')).toHaveLength(8);
  });

  it('moves to the last tab with ArrowLeft from the first', async () => {
    const user = renderApp('/pay-bands');

    const india = await screen.findByRole('tab', { name: 'India · INR' });
    india.focus();
    await user.keyboard('{ArrowLeft}');

    expect(screen.getByRole('tab', { name: 'Singapore · SGD' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('says in the sheet that the group could not load, when it did not', async () => {
    api.answer('/api/pay-bands/group', () => new Response('{}', { status: 500 }));
    renderApp('/pay-bands?country=IN&jobTitle=Software%20Engineer');

    const dialog = within(await screen.findByRole('dialog', { name: 'Software Engineer · India' }));

    expect(await dialog.findByText('Could not load this group')).toBeInTheDocument();
  });

  it('says in the sheet that the group has no one in it on a 404', async () => {
    api.answer('/api/pay-bands/group', () => new Response('{}', { status: 404 }));
    renderApp('/pay-bands?country=IN&jobTitle=Software%20Engineer');

    const dialog = within(await screen.findByRole('dialog', { name: 'Software Engineer · India' }));

    expect(await dialog.findByText('This group has no one in it')).toBeInTheDocument();
  });
});
