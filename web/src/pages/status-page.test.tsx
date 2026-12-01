import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../app';

const fakeFetch = vi.fn<typeof fetch>();

function renderStatusPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/status']}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

// A request that never finishes keeps the page in its loading state.
function requestStaysPending() {
  fakeFetch.mockReturnValue(new Promise(() => {}));
}

describe('status page', () => {
  beforeEach(() => {
    fakeFetch.mockReset();
    vi.stubGlobal('fetch', fakeFetch);
  });

  it('shows a loading skeleton while the health request is pending', () => {
    requestStaysPending();

    renderStatusPage();

    expect(screen.getByRole('status', { name: 'Loading status' })).toBeInTheDocument();
  });

  it('says the server can take about a minute to wake up while loading', () => {
    requestStaysPending();

    renderStatusPage();

    expect(screen.getByText('The server can take about a minute to wake up.')).toBeInTheDocument();
  });

  it('requests /api/health on the configured API address', () => {
    requestStaysPending();

    renderStatusPage();

    expect(fakeFetch).toHaveBeenCalledWith('http://api.test/api/health');
  });
});
