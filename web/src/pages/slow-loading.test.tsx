import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { employeePage, fakeApi } from '../test/fake-api';
import { renderApp } from '../test/render-app';

let api: ReturnType<typeof fakeApi>;
const SLOW = 'Still loading, one moment…';

beforeEach(() => {
  api = fakeApi();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

const wait = (seconds: number) => act(() => vi.advanceTimersByTime(seconds * 1000));

// An answer that arrives when the test says so.
function slowAnswer(path: string) {
  let arrive = () => {};
  api.answer(
    path,
    () =>
      new Promise((resolve) => {
        arrive = () =>
          resolve(path === '/api/employees' ? Response.json(employeePage()) : Response.json({}));
      }),
  );
  return () => act(async () => arrive());
}

describe('opening the app', () => {
  it('asks the health check once and shows nothing when it fails', async () => {
    renderApp('/people');
    await screen.findByText('Asha Rao');

    expect(api.requestsTo('/api/health')).toHaveLength(1);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('a slow first load of People', () => {
  it('adds one quiet line after 3 seconds', async () => {
    slowAnswer('/api/employees');
    renderApp('/people');
    await screen.findByRole('status', { name: 'Loading employees' });

    await wait(2.5);
    expect(screen.queryByText(SLOW)).not.toBeInTheDocument();
    await wait(1);

    expect(screen.getByText(SLOW)).toHaveAttribute('role', 'status');
  });

  it('shows no line when the data comes within 3 seconds', async () => {
    renderApp('/people');
    await screen.findByText('Asha Rao');

    await wait(5);

    expect(screen.queryByText(SLOW)).not.toBeInTheDocument();
  });

  it('removes the line when the data arrives', async () => {
    const arrive = slowAnswer('/api/employees');
    renderApp('/people');
    await wait(3.5);
    expect(screen.getByText(SLOW)).toBeInTheDocument();

    await arrive();

    expect(await screen.findByText('Asha Rao')).toBeInTheDocument();
    expect(screen.queryByText(SLOW)).not.toBeInTheDocument();
  });

  it('shows the error banner instead when the request fails', async () => {
    api.answer('/api/employees', () => new Response('{}', { status: 500 }));
    renderApp('/people');

    expect(await screen.findByText('Could not load employees')).toBeInTheDocument();
    await wait(5);

    expect(screen.queryByText(SLOW)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});

describe('a slow first load of Pay bands', () => {
  it('adds the same line after 3 seconds', async () => {
    slowAnswer('/api/pay-bands');
    renderApp('/pay-bands');
    await screen.findByTestId('matrix-skeleton');

    await wait(3.5);

    expect(screen.getByText(SLOW)).toHaveAttribute('role', 'status');
  });
});
