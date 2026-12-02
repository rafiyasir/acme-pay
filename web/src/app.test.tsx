import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';
import { fakeApi } from './test/fake-api';

function CurrentPath() {
  return <output aria-label="Current path">{useLocation().pathname}</output>;
}

function renderApp(path = '/people') {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <App />
        <CurrentPath />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('app shell', () => {
  // The People page asks the API for employees.
  beforeEach(() => {
    fakeApi();
  });

  it('shows "acme pay" and a primary navigation with People and Pay bands', () => {
    renderApp();

    expect(screen.getByRole('banner')).toHaveTextContent('acme pay');
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    expect(within(nav).getByRole('link', { name: 'People' })).toHaveAttribute('href', '/people');
    expect(within(nav).getByRole('link', { name: 'Pay bands' })).toHaveAttribute(
      'href',
      '/pay-bands',
    );
  });

  it('takes you to People when the logo is pressed, from any page', async () => {
    renderApp('/pay-bands');

    await userEvent.click(
      within(screen.getByRole('banner')).getByRole('link', { name: 'acme pay' }),
    );

    expect(screen.getByLabelText('Current path')).toHaveTextContent('/people');
  });

  it('shows a focus ring on the logo link', () => {
    renderApp();

    expect(screen.getByRole('link', { name: 'acme pay' })).toHaveClass('focus-visible:ring-2');
  });

  it('marks only the link of the current page with aria-current', () => {
    renderApp('/pay-bands');

    expect(screen.getByRole('link', { name: 'Pay bands' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'People' })).not.toHaveAttribute('aria-current');
  });

  it('shows the page titled "Pay bands" when Pay bands is chosen', async () => {
    renderApp('/people');

    await userEvent.click(screen.getByRole('link', { name: 'Pay bands' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Pay bands' })).toBeInTheDocument();
  });

  it('redirects / to /people', () => {
    renderApp('/');

    expect(screen.getByLabelText('Current path')).toHaveTextContent('/people');
  });

  it('redirects an unknown path to /people', () => {
    renderApp('/payroll/2025');

    expect(screen.getByLabelText('Current path')).toHaveTextContent('/people');
  });
});

describe('search shortcut', () => {
  beforeEach(() => {
    fakeApi();
  });

  const searchBox = () => screen.getByRole('searchbox', { name: 'Search employees' });

  it('focuses the People search box from the Search pill of the top bar', async () => {
    renderApp('/people');

    await userEvent.click(
      within(screen.getByRole('banner')).getByRole('button', { name: /^Search/ }),
    );

    expect(searchBox()).toHaveFocus();
  });

  it.each([
    ['⌘K', { key: 'k', metaKey: true }],
    ['Ctrl+K', { key: 'k', ctrlKey: true }],
  ])('focuses the search box on %s, without the browser default', (_name, keys) => {
    renderApp('/people');

    // False means the default of the browser was prevented.
    const defaultAllowed = fireEvent.keyDown(document.body, keys);

    expect(defaultAllowed).toBe(false);
    expect(searchBox()).toHaveFocus();
  });

  it('goes from Pay bands to People and focuses the search box, from the pill', async () => {
    renderApp('/pay-bands');

    await userEvent.click(screen.getByRole('button', { name: /^Search/ }));

    expect(screen.getByLabelText('Current path')).toHaveTextContent('/people');
    expect(searchBox()).toHaveFocus();
  });

  it('goes from Pay bands to People and focuses the search box, from the shortcut', async () => {
    renderApp('/pay-bands');

    fireEvent.keyDown(document.body, { key: 'k', ctrlKey: true });

    expect(await screen.findByRole('searchbox', { name: 'Search employees' })).toHaveFocus();
    expect(screen.getByLabelText('Current path')).toHaveTextContent('/people');
  });

  it.each([
    ['MacIntel', '⌘K'],
    ['iPad', '⌘K'],
    ['Win32', 'Ctrl K'],
    ['Linux x86_64', 'Ctrl K'],
  ])('labels the pill on %s as %s', (platform, label) => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);

    renderApp('/people');

    expect(screen.getByRole('button', { name: /^Search/ })).toHaveTextContent(`Search ${label}`);
  });

  it.each([
    ['Ctrl+Shift+K', { key: 'K', ctrlKey: true, shiftKey: true }],
    // AltGr arrives as Ctrl with Alt on Windows, and types characters on some keyboards.
    ['Ctrl+Alt+K', { key: 'k', ctrlKey: true, altKey: true }],
  ])('leaves %s to the browser', (_name, keys) => {
    renderApp('/people');

    const defaultAllowed = fireEvent.keyDown(document.body, keys);

    expect(defaultAllowed).toBe(true);
    expect(searchBox()).not.toHaveFocus();
  });
});
