import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi, tenEmployees } from '../test/fake-api';
import { renderApp } from '../test/render-app';

let api: ReturnType<typeof fakeApi>;

beforeEach(() => {
  api = fakeApi();
});

describe('people table', () => {
  it('requests the employees with the parameters in the URL', async () => {
    renderApp('/people?search=rao&country=IN&country=US&sort=salary&order=desc&page=2');

    await waitFor(() =>
      expect(api.requestsTo('/api/employees')).toContain(
        '/api/employees?search=rao&country=IN&country=US&sort=salary&order=desc&page=2',
      ),
    );
  });

  it('shows name, initials, job title, department, country, gross, net and vs median', async () => {
    renderApp();

    const row = await screen.findByRole('row', { name: /Asha Rao/ });

    expect(
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual([
      'ARAsha Rao',
      'Software Engineer',
      'Engineering',
      'India',
      'INR 18,40,000',
      'INR 16,56,000',
      '+8%',
    ]);
  });

  it('shows skeleton rows while the list is loading', () => {
    api.answer('/api/employees', () => new Promise(() => {}));

    renderApp();

    expect(screen.getByRole('status', { name: 'Loading employees' })).toBeInTheDocument();
  });

  it('shows which of the employees are listed, with Previous disabled on the first page', async () => {
    api.list({ items: tenEmployees(), total: 10_000 });

    renderApp();

    expect(await screen.findByText('1–10 of 10,000')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();
  });
});
