import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { employeeDetail, fakeApi, tenEmployees } from '../test/fake-api';
import { renderApp } from '../test/render-app';

let api: ReturnType<typeof fakeApi>;

beforeEach(() => {
  api = fakeApi();
});

const ASHA = '0b0c8f4e-0000-4000-8000-000000000001';
const nav = (name: 'People' | 'Pay bands') =>
  within(screen.getByRole('navigation', { name: 'Primary' })).getByRole('link', { name });
const matrix = () => screen.getByRole('region', { name: 'Pay band matrix' });

describe('the cache between screens', () => {
  it('loads Pay bands in the background once People is up, and opens it without asking again', async () => {
    const user = renderApp('/people');
    await waitFor(() => expect(api.requestsTo('/api/pay-bands')).toHaveLength(1));
    await waitFor(() => expect(api.requestsTo('/api/reference-data')).toHaveLength(1));

    await user.click(nav('Pay bands'));

    expect(matrix()).toBeInTheDocument();
    expect(screen.queryByTestId('matrix-skeleton')).not.toBeInTheDocument();
    expect(api.requestsTo('/api/pay-bands')).toHaveLength(1);
  });

  it('shows a People view opened less than 30 seconds ago without asking again', async () => {
    const user = renderApp('/people');
    await screen.findByText('Asha Rao');
    await waitFor(() => expect(api.requestsTo('/api/pay-bands')).toHaveLength(1));

    await user.click(nav('Pay bands'));
    await screen.findByRole('region', { name: 'Pay band matrix' });
    await user.click(nav('People'));

    expect(await screen.findByText('Asha Rao')).toBeInTheDocument();
    expect(api.requestsTo('/api/employees')).toHaveLength(1);
  });

  it('asks for the next page once the page is up, and shows it at once', async () => {
    api.list({ items: tenEmployees(), total: 25 });
    const user = renderApp('/people');
    await screen.findByText('Employee 0');
    const secondPage = () =>
      api.requestsTo('/api/employees').filter((request) => request.includes('page=2'));
    await waitFor(() => expect(secondPage()).toHaveLength(1));

    await user.click(screen.getByRole('button', { name: 'Next page' }));

    expect(screen.queryByRole('status', { name: 'Loading employees' })).not.toBeInTheDocument();
    expect(secondPage()).toHaveLength(1);
  });

  it('asks for a group when its tile is hovered, and shows it at once when chosen', async () => {
    const user = renderApp('/pay-bands');
    const tile = await within(
      await screen.findByRole('region', { name: 'Pay band matrix' }),
    ).findByRole('button', { name: /^QA Engineer in United States/ });
    const asked = () =>
      api.requestsTo('/api/pay-bands/group').filter((request) => request.includes('QA'));

    await user.hover(tile);
    await waitFor(() => expect(asked()).toHaveLength(1));
    await user.click(tile);

    expect(screen.queryByTestId('group-skeleton')).not.toBeInTheDocument();
    expect(asked()).toHaveLength(1);
  });

  it('shows nothing when a background request fails', async () => {
    api.answer('/api/pay-bands', () => new Response('{}', { status: 500 }));

    renderApp('/people');
    await screen.findByText('Asha Rao');
    await waitFor(() => expect(api.requestsTo('/api/pay-bands')).toHaveLength(1));

    expect(screen.queryByText(/Could not load/)).not.toBeInTheDocument();
  });

  it('asks for the pay bands again after a save, so the figures are not out of date', async () => {
    api.answer(`PATCH /api/employees/${ASHA}`, () =>
      Response.json(employeeDetail({ fullName: 'Asha Iyer' })),
    );
    const user = renderApp(`/people?employee=${ASHA}&form=edit`);
    const heading = await screen.findByRole('heading', { name: 'Edit employee' });
    const form = within(heading.closest('form')!);
    await waitFor(() => expect(api.requestsTo('/api/pay-bands')).toHaveLength(1));

    await user.clear(form.getByLabelText('Full name *'));
    await user.type(form.getByLabelText('Full name *'), 'Asha Iyer');
    await user.click(form.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(api.writes()).toHaveLength(1));
    await user.click(nav('Pay bands'));

    await waitFor(() => expect(api.requestsTo('/api/pay-bands')).toHaveLength(2));
  });
});
