import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { employeeDetail, fakeApi } from '../test/fake-api';
import { renderApp } from '../test/render-app';

let api: ReturnType<typeof fakeApi>;

beforeEach(() => {
  api = fakeApi();
});

const address = () => screen.getByLabelText('Current address');
const ASHA = '0b0c8f4e-0000-4000-8000-000000000001';
const card = () => screen.findByRole('complementary', { name: 'Employee details' });

describe('opening the detail card', () => {
  it('opens the card on a row and puts the employee in the URL, keeping the view', async () => {
    const user = renderApp('/people?search=rao&country=IN&sort=salary&order=desc&page=2');

    await user.click(await screen.findByRole('button', { name: 'Asha Rao' }));

    await card();
    expect(address()).toHaveTextContent(
      `/people?search=rao&country=IN&sort=salary&order=desc&page=2&employee=${ASHA}`,
    );
  });

  it('shows the card of the employee in the URL', async () => {
    renderApp(`/people?employee=${ASHA}`);

    expect(await card()).toBeInTheDocument();
    expect(api.requestsTo(`/api/employees/${ASHA}`)).toHaveLength(1);
  });

  it('shows name, title, country, gross, deduction, net annual and net monthly with currencies', async () => {
    renderApp(`/people?employee=${ASHA}`);

    const details = within(await card());

    expect(await details.findByRole('heading', { name: 'Asha Rao' })).toBeInTheDocument();
    expect(details.getByText('Software Engineer · India')).toBeInTheDocument();
    expect(details.getByText('INR 18,40,000')).toBeInTheDocument();
    expect(details.getByText('TDS (10%)')).toBeInTheDocument();
    expect(details.getByText('− INR 1,84,000')).toBeInTheDocument();
    expect(details.getByText('INR 16,56,000')).toBeInTheDocument();
    expect(details.getByText('INR 1,38,000')).toBeInTheDocument();
  });

  it('says there is no deduction rule when the API gives none (D3)', async () => {
    api.answer(`/api/employees/${ASHA}`, () =>
      Response.json(employeeDetail({ deduction: null, country: 'GB' })),
    );

    renderApp(`/people?employee=${ASHA}`);

    expect(await within(await card()).findByText('No deduction rule')).toBeInTheDocument();
  });

  it('shows the delta and the median from the API', async () => {
    renderApp(`/people?employee=${ASHA}`);

    const details = within(await card());

    expect(await details.findByText('+8%')).toBeInTheDocument();
    expect(details.getByText('above median')).toBeInTheDocument();
    expect(details.getByText(/median INR 17,00,000/)).toBeInTheDocument();
  });

  it('says how many people are in the same role and country, the employee included', async () => {
    renderApp(`/people?employee=${ASHA}`);

    expect(
      await within(await card()).findByText('Among 1,240 people in the same role and country'),
    ).toBeInTheDocument();
  });

  it('shows the lowest and highest salary of a group of 5 or more (P6)', async () => {
    api.answer(`/api/employees/${ASHA}`, () =>
      Response.json(employeeDetail({ groupHeadcount: 5 })),
    );

    renderApp(`/people?employee=${ASHA}`);

    const details = within(await card());

    expect(await details.findByText('INR 9,35,000')).toBeInTheDocument();
    expect(details.getByText('INR 30,60,000')).toBeInTheDocument();
    expect(details.queryByText('Too few people for a range')).not.toBeInTheDocument();
  });

  it('shows "Too few people for a range" for a group of fewer than 5, with the median and delta (P6)', async () => {
    api.answer(`/api/employees/${ASHA}`, () =>
      Response.json(employeeDetail({ groupHeadcount: 4 })),
    );

    renderApp(`/people?employee=${ASHA}`);

    const details = within(await card());

    expect(await details.findByText('Too few people for a range')).toBeInTheDocument();
    expect(details.queryByText('INR 9,35,000')).not.toBeInTheDocument();
    expect(details.getByText('+8%')).toBeInTheDocument();
    expect(details.getByText(/median INR 17,00,000/)).toBeInTheDocument();
  });

  it('draws no bar when a group of 5 or more all earn the same, and says so (P6)', async () => {
    const same = { amount: 1_700_000, currency: 'INR' };
    api.answer(`/api/employees/${ASHA}`, () =>
      Response.json(employeeDetail({ groupHeadcount: 6, groupMin: same, groupMax: same })),
    );

    renderApp(`/people?employee=${ASHA}`);

    const details = within(await card());

    expect(await details.findByText('Everyone in this group earns the same')).toBeInTheDocument();
    expect(details.queryByTestId('band-bar')).not.toBeInTheDocument();
    expect(details.getByText(/median INR 17,00,000/)).toBeInTheDocument();
  });

  it('shows "At median" and no bar for a group of one', async () => {
    api.answer(`/api/employees/${ASHA}`, () =>
      Response.json(
        employeeDetail({
          groupHeadcount: 1,
          payPosition: 'at',
          vsMedianPercent: 0,
          groupMin: { amount: 1_840_000, currency: 'INR' },
          groupMax: { amount: 1_840_000, currency: 'INR' },
        }),
      ),
    );

    renderApp(`/people?employee=${ASHA}`);

    const details = within(await card());

    expect(await details.findByText('At median')).toBeInTheDocument();
    expect(details.queryByTestId('band-bar')).not.toBeInTheDocument();
  });
});

describe('the card while loading and when it fails', () => {
  it('shows a skeleton while the card loads', async () => {
    api.answer(`/api/employees/${ASHA}`, () => new Promise(() => {}));

    renderApp(`/people?employee=${ASHA}`);

    expect(await screen.findByRole('status', { name: 'Loading employee' })).toBeInTheDocument();
  });

  it('shows an error with "Try again", which requests the employee again', async () => {
    api.answer(`/api/employees/${ASHA}`, () => new Response('', { status: 500 }));
    const user = renderApp(`/people?employee=${ASHA}`);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not load this employee');

    api.answer(`/api/employees/${ASHA}`, () => Response.json(employeeDetail()));
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Asha Rao' })).toBeInTheDocument();
    expect(api.requestsTo(`/api/employees/${ASHA}`)).toHaveLength(2);
  });

  it('says the employee no longer exists, refreshes the list and goes back to people', async () => {
    api.answer(`/api/employees/${ASHA}`, () =>
      Response.json(
        { error: { code: 'NOT_FOUND', message: 'No employee', details: [] } },
        { status: 404 },
      ),
    );
    const user = renderApp(`/people?search=rao&employee=${ASHA}`);

    expect(await screen.findByText('This employee no longer exists')).toBeInTheDocument();
    const listRequests = api.requestsTo('/api/employees').length;

    await user.click(screen.getByRole('button', { name: 'Back to people' }));

    await waitFor(() => expect(address()).toHaveTextContent('/people?search=rao'));
    expect(address()).not.toHaveTextContent('employee=');
    await waitFor(() =>
      expect(api.requestsTo('/api/employees').length).toBeGreaterThan(listRequests),
    );
  });
});

describe('the buttons of the card', () => {
  it('closes with an X in the notch, and has no pencil and no second Close at the bottom', async () => {
    renderApp(`/people?employee=${ASHA}`);
    const facts = within(await card());
    await facts.findByText('Gross annual');

    // The X sits beside the masked card, not in it, or the mask would hide it.
    expect(screen.getAllByRole('button', { name: 'Close' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Close' }).closest('aside')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Open edit form' })).not.toBeInTheDocument();
  });

  it('shows a pencil on Edit and a bin on Delete, with the words kept', async () => {
    renderApp(`/people?employee=${ASHA}`);
    const facts = within(await card());

    const edit = await facts.findByRole('button', { name: 'Edit' });
    const remove = facts.getByRole('button', { name: 'Delete' });

    expect(edit.querySelector('svg')).not.toBeNull();
    expect(remove.querySelector('svg')).not.toBeNull();
  });

  it('shows the initials in ink', async () => {
    renderApp(`/people?employee=${ASHA}`);

    const initials = await within(await card()).findByText('AR');

    expect(initials).toHaveClass('text-ink');
  });
});

describe('closing the card', () => {
  it('removes the employee from the URL and returns the focus to the row', async () => {
    const user = renderApp('/people?search=rao');
    const row = await screen.findByRole('button', { name: 'Asha Rao' });
    await user.click(row);

    await card();
    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(address()).toHaveTextContent('/people?search=rao');
    expect(address()).not.toHaveTextContent('employee=');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Asha Rao' })).toHaveFocus());
  });

  it('closes when the browser goes back', async () => {
    const user = renderApp('/people');
    await user.click(await screen.findByRole('button', { name: 'Asha Rao' }));
    await card();

    await user.click(screen.getByRole('button', { name: 'Browser back' }));

    expect(
      screen.queryByRole('complementary', { name: 'Employee details' }),
    ).not.toBeInTheDocument();
  });
});

describe('the card on a narrow screen', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(width < 640px)',
      addEventListener() {},
      removeEventListener() {},
    }));
  });

  it('is a bottom sheet named after the employee', async () => {
    const user = renderApp('/people');

    await user.click(await screen.findByRole('button', { name: /Asha Rao/ }));

    expect(await screen.findByRole('dialog', { name: 'Asha Rao' })).toBeInTheDocument();
  });

  it('closes with an X outside the masked body, and has no Close at the bottom', async () => {
    const user = renderApp(`/people?employee=${ASHA}`);
    const sheet = within(await screen.findByRole('dialog', { name: 'Asha Rao' }));
    await sheet.findByText('Gross annual');

    const close = sheet.getByRole('button', { name: 'Close' });
    expect(sheet.getAllByRole('button', { name: 'Close' })).toHaveLength(1);
    // The mask would hide a button inside the body.
    expect(close.closest('.sheet-notch')).toBeNull();

    await user.click(close);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(address()).not.toHaveTextContent('employee=');
  });

  it('closes with Escape', async () => {
    const user = renderApp(`/people?employee=${ASHA}`);
    await screen.findByRole('dialog', { name: 'Asha Rao' });

    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(address()).not.toHaveTextContent('employee=');
  });
});
