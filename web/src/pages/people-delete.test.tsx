import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi } from '../test/fake-api';
import { renderApp } from '../test/render-app';

let api: ReturnType<typeof fakeApi>;

beforeEach(() => {
  api = fakeApi();
});

const address = () => screen.getByLabelText('Current address');
const ASHA = '0b0c8f4e-0000-4000-8000-000000000001';
const DELETE_ASHA = `DELETE /api/employees/${ASHA}`;

async function askToDelete(user: ReturnType<typeof renderApp>) {
  const card = await screen.findByRole('complementary', { name: 'Employee details' });
  await user.click(await within(card).findByRole('button', { name: 'Delete' }));
  return screen.findByRole('alertdialog', { name: 'Delete Asha Rao?' });
}

describe('deleting an employee', () => {
  it('asks first, naming the employee and saying it cannot be undone, with the focus on Cancel (E9)', async () => {
    const user = renderApp(`/people?employee=${ASHA}`);

    const dialog = await askToDelete(user);

    expect(dialog).toHaveAccessibleDescription(
      'This removes the employee and their salary record from acme-pay. It cannot be undone.',
    );
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(api.writes()).toEqual([]);
  });

  it('closes on Cancel and on Escape and deletes nothing', async () => {
    const user = renderApp(`/people?employee=${ASHA}`);
    const dialog = await askToDelete(user);

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    await askToDelete(user);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(api.writes()).toEqual([]);
    expect(address()).toHaveTextContent(`employee=${ASHA}`);
  });

  it('deletes, closes the dialog and the card, refreshes the list and says it was deleted', async () => {
    api.answer(DELETE_ASHA, () => new Response(null, { status: 204 }));
    const user = renderApp(`/people?employee=${ASHA}`);
    const dialog = await askToDelete(user);
    const listRequests = api.requestsTo('/api/employees').length;

    await user.click(within(dialog).getByRole('button', { name: 'Delete employee' }));

    expect(await screen.findByRole('status', { name: 'Notification' })).toHaveTextContent(
      'Asha Rao deleted',
    );
    expect(screen.getByRole('status', { name: 'Notification' })).toHaveTextContent(
      'They are removed from the list.',
    );
    expect(api.writes()).toEqual([{ request: DELETE_ASHA, body: undefined }]);
    await waitFor(() => expect(address()).not.toHaveTextContent('employee='));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(api.requestsTo('/api/employees').length).toBeGreaterThan(listRequests),
    );
  });

  it('puts the keyboard focus on the add button once the deleted employee is gone', async () => {
    api.answer(DELETE_ASHA, () => new Response(null, { status: 204 }));
    const user = renderApp(`/people?employee=${ASHA}`);
    const dialog = await askToDelete(user);

    await user.click(within(dialog).getByRole('button', { name: 'Delete employee' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Add employee' })).toHaveFocus());
  });

  it('disables the button while the request is on its way', async () => {
    api.answer(DELETE_ASHA, () => new Promise(() => {}));
    const user = renderApp(`/people?employee=${ASHA}`);
    const dialog = await askToDelete(user);
    const confirm = within(dialog).getByRole('button', { name: 'Delete employee' });

    await user.click(confirm);

    await waitFor(() => expect(confirm).toBeDisabled());
    await user.click(confirm);
    expect(api.writes()).toHaveLength(1);
  });

  it('keeps the dialog open and offers Retry in a toast when the delete fails', async () => {
    api.answer(DELETE_ASHA, () => {
      throw new TypeError('Failed to fetch');
    });
    const user = renderApp(`/people?employee=${ASHA}`);
    const dialog = await askToDelete(user);

    await user.click(within(dialog).getByRole('button', { name: 'Delete employee' }));

    const toast = await screen.findByRole('alert', { name: 'Notification' });
    expect(toast).toHaveTextContent('Could not delete');
    expect(toast).toHaveTextContent('Nothing was changed. Check the connection.');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    api.answer(DELETE_ASHA, () => new Response(null, { status: 204 }));
    await user.click(within(toast).getByRole('button', { name: 'Retry' }));

    expect(await screen.findByRole('status', { name: 'Notification' })).toHaveTextContent(
      'Asha Rao deleted',
    );
  });

  it('says the employee no longer exists and refreshes the list when they were already deleted', async () => {
    api.answer(DELETE_ASHA, () =>
      Response.json(
        { error: { code: 'NOT_FOUND', message: 'None', details: [] } },
        { status: 404 },
      ),
    );
    const user = renderApp(`/people?employee=${ASHA}`);
    const dialog = await askToDelete(user);
    const listRequests = api.requestsTo('/api/employees').length;

    await user.click(within(dialog).getByRole('button', { name: 'Delete employee' }));

    expect(await screen.findByText('This employee no longer exists')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(api.requestsTo('/api/employees').length).toBeGreaterThan(listRequests),
    );
  });
});
