import {
  focusManager,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../app';

const fakeFetch = vi.fn<typeof fetch>();

function renderStatusPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={['/status']}>
        <App />
        {/* The status page is not in the navigation, so the tests need their own way back. */}
        <Link to="/status">Back to status</Link>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

// A request that never finishes keeps the page in its loading state.
function requestStaysPending() {
  fakeFetch.mockReturnValue(new Promise(() => {}));
}

function respondWith(status: number, body: unknown) {
  fakeFetch.mockResolvedValue(Response.json(body, { status }));
}

describe('status page', () => {
  beforeEach(() => {
    fakeFetch.mockReset();
    vi.stubGlobal('fetch', fakeFetch);
  });

  // Both are shared by every query client, so put them back for the next test.
  afterEach(() => {
    onlineManager.setOnline(true);
    focusManager.setFocused(undefined);
  });

  it('shows a loading skeleton while the health request is pending', () => {
    requestStaysPending();

    renderStatusPage();

    expect(screen.getByRole('status', { name: 'Loading status' })).toBeInTheDocument();
  });

  it('says the server can take about a minute to wake up while loading', () => {
    requestStaysPending();

    renderStatusPage();

    expect(screen.getByRole('status', { name: 'Loading status' })).toHaveTextContent(
      'The server can take about a minute to wake up.',
    );
  });

  it('requests /api/health on the configured API address', () => {
    requestStaysPending();

    renderStatusPage();

    expect(fakeFetch).toHaveBeenCalledWith('http://api.test/api/health');
  });

  it('shows API "OK" and Database "OK" for a healthy response', async () => {
    respondWith(200, { status: 'ok', db: 'ok' });

    renderStatusPage();

    expect((await screen.findByText('API')).closest('div')).toHaveTextContent('APIOK');
    expect(screen.getByText('Database').closest('div')).toHaveTextContent('DatabaseOK');
    expect(screen.queryByRole('status', { name: 'Loading status' })).not.toBeInTheDocument();
  });

  it('says the database is not responding for a 503 degraded response', async () => {
    respondWith(503, { status: 'degraded', db: 'down' });

    renderStatusPage();

    const banner = await screen.findByRole('alert');
    expect(banner).toHaveTextContent('The database is not responding.');
    expect(within(banner).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('says the server did not respond after a network failure', async () => {
    fakeFetch.mockRejectedValue(new TypeError('Failed to fetch'));

    renderStatusPage();

    const banner = await screen.findByRole('alert');
    expect(banner).toHaveTextContent('The server did not respond.');
    expect(within(banner).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it.each([
    ['another status', new Response('Bad gateway', { status: 502 })],
    ['a body that is not JSON', new Response('<html></html>')],
    ['an unexpected JSON body', Response.json({ status: 'up' })],
    ['a 503 that is not from the health check', new Response('Unavailable', { status: 503 })],
  ])('says the server did not respond for %s', async (_case, response) => {
    fakeFetch.mockResolvedValue(response);

    renderStatusPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('The server did not respond.');
  });

  it('requests health again on "Try again" and shows the card when it succeeds', async () => {
    fakeFetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    fakeFetch.mockResolvedValueOnce(Response.json({ status: 'ok', db: 'ok' }));
    renderStatusPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Database')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(fakeFetch).toHaveBeenCalledTimes(2);
  });

  it('asks again on a new visit instead of showing the last answer', async () => {
    respondWith(200, { status: 'ok', db: 'ok' });
    renderStatusPage();
    await screen.findByText('Database');
    await userEvent.click(screen.getByRole('link', { name: 'People' }));
    requestStaysPending();

    await userEvent.click(screen.getByRole('link', { name: 'Back to status' }));

    expect(screen.getByRole('status', { name: 'Loading status' })).toBeInTheDocument();
    expect(screen.queryByText('Database')).not.toBeInTheDocument();
  });

  it('says the server did not respond when the browser is offline', async () => {
    onlineManager.setOnline(false);
    fakeFetch.mockRejectedValue(new TypeError('Failed to fetch'));

    renderStatusPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('The server did not respond.');
  });

  it.each([
    [
      'the window gets focus again',
      () => {
        focusManager.setFocused(false);
        focusManager.setFocused(true);
      },
    ],
    [
      'the browser reconnects',
      () => {
        onlineManager.setOnline(false);
        onlineManager.setOnline(true);
      },
    ],
  ])('does not retry on its own when %s', async (_case, comeBack) => {
    fakeFetch.mockRejectedValue(new TypeError('Failed to fetch'));
    renderStatusPage();
    await screen.findByRole('alert');

    await act(async () => comeBack());

    expect(fakeFetch).toHaveBeenCalledTimes(1);
  });
});
