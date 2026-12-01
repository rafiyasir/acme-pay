import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import { App } from './app';

function CurrentPath() {
  return <output aria-label="Current path">{useLocation().pathname}</output>;
}

function renderApp(path = '/people') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <CurrentPath />
    </MemoryRouter>,
  );
}

describe('app shell', () => {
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
