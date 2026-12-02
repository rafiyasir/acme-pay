import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi } from '../test/fake-api';
import { renderApp } from '../test/render-app';

beforeEach(() => {
  fakeApi();
  // Answers the one media query the app asks: is the screen narrower than 640px?
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(width < 640px)',
    addEventListener() {},
    removeEventListener() {},
  }));
});

const header = () => within(screen.getByRole('banner'));

describe('the header on a phone', () => {
  it('has the logo, search, Export and add on People, with the navigation below', async () => {
    renderApp('/people');

    expect(header().getByRole('link', { name: 'acme pay' })).toHaveAttribute('href', '/people');
    expect(header().getByRole('button', { name: 'Search' })).toBeInTheDocument();
    expect(header().getByRole('link', { name: 'Export' })).toBeInTheDocument();
    expect(header().getByRole('button', { name: 'Add employee' })).toBeInTheDocument();
    expect(header().getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
    // The one add button, so the focus has one place to return to.
    expect(screen.getAllByRole('button', { name: 'Add employee' })).toHaveLength(1);
  });

  it('opens the add form from the add circle', async () => {
    const user = renderApp('/people');

    await user.click(header().getByRole('button', { name: 'Add employee' }));

    expect(screen.getByLabelText('Current address')).toHaveTextContent('form=add');
  });

  it('has only the logo and search on Pay bands', () => {
    renderApp('/pay-bands');

    expect(header().getByRole('button', { name: 'Search' })).toBeInTheDocument();
    expect(header().queryByRole('link', { name: 'Export' })).not.toBeInTheDocument();
    expect(header().queryByRole('button', { name: 'Add employee' })).not.toBeInTheDocument();
  });

  it('takes you to the search box on People when Search is pressed on another page', async () => {
    const user = renderApp('/pay-bands');

    await user.click(header().getByRole('button', { name: 'Search' }));

    const box = await screen.findByRole('searchbox', { name: 'Search employees' });
    await waitFor(() => expect(box).toHaveFocus());
  });

  it('puts the focus in the search box when Search is pressed on People', async () => {
    const user = renderApp('/people');

    await user.click(header().getByRole('button', { name: 'Search' }));

    expect(screen.getByRole('searchbox', { name: 'Search employees' })).toHaveFocus();
  });
});

describe('People on a phone', () => {
  it('says how many people and countries there are', async () => {
    renderApp('/people');

    expect(await screen.findByText('10,000 people · 6 countries')).toBeInTheDocument();
  });

  it('shows a placeholder for the count line while it loads', () => {
    renderApp('/people');

    expect(screen.getByTestId('count-skeleton')).toBeInTheDocument();
  });

  it('has no headcount bar, no Pay bands link and no notched panel', async () => {
    renderApp('/people');
    await screen.findByText('10,000 people · 6 countries');

    expect(screen.queryByRole('img', { name: /Headcount by country/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^Pay bands ↗/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Employees' })).not.toBeInTheDocument();
  });

  it('keeps the filters in one scrolling row that fades out on the right', () => {
    renderApp('/people');

    const row = screen.getByRole('group', { name: 'Filters' });

    expect(row).toHaveClass('overflow-x-auto');
    expect(row).not.toHaveClass('flex-wrap');
    expect(within(row).getAllByRole('button')).toHaveLength(4);
    expect(row.parentElement).toHaveAttribute('data-fade', 'right');
  });

  it('opens a filter menu that is the width of the screen less 16px on each side', async () => {
    const user = renderApp('/people');

    await user.click(screen.getByRole('button', { name: /^Country/ }));

    expect(await screen.findByRole('dialog', { name: 'Filter by country' })).toHaveClass(
      'w-[calc(100vw-32px)]',
    );
  });
});
