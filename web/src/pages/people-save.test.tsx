import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { employeeDetail, fakeApi } from '../test/fake-api';
import { renderApp } from '../test/render-app';

let api: ReturnType<typeof fakeApi>;

beforeEach(() => {
  api = fakeApi();
});

const address = () => screen.getByLabelText('Current address');
const ASHA = '0b0c8f4e-0000-4000-8000-000000000001';
const PATCH_ASHA = `PATCH /api/employees/${ASHA}`;

async function form(name: 'Add employee' | 'Edit employee') {
  const heading = await screen.findByRole('heading', { name });
  return within(heading.closest('form')!);
}

async function fillNewEmployee(user: UserEvent, fields: Awaited<ReturnType<typeof form>>) {
  await user.type(fields.getByLabelText('Full name *'), 'Meera Nair');
  await user.type(fields.getByLabelText('Work email *'), 'meera.nair@acme.example');
  await user.selectOptions(fields.getByLabelText('Job title *'), 'Product Manager');
  await user.selectOptions(fields.getByLabelText('Country *'), 'India');
  fireEvent.change(fields.getByLabelText('Hire date *'), { target: { value: '2025-02-03' } });
  await user.type(fields.getByLabelText('Gross annual salary *'), '1,20,000');
  await user.click(fields.getByRole('radio', { name: 'Part-time' }));
}

const newEmployeeBody = {
  fullName: 'Meera Nair',
  email: 'meera.nair@acme.example',
  jobTitle: 'Product Manager',
  country: 'IN',
  employmentType: 'part-time',
  hireDate: '2025-02-03',
  salary: 120_000,
};

function created(changes: Record<string, unknown> = {}) {
  return Response.json(
    employeeDetail({ id: 'new-id', code: 'EMP-10001', fullName: 'Meera Nair', ...changes }),
    { status: 201 },
  );
}

describe('saving an edit', () => {
  it('sends only the fields that changed, with PATCH', async () => {
    api.answer(PATCH_ASHA, () => Response.json(employeeDetail({ fullName: 'Asha Iyer' })));
    const user = renderApp(`/people?employee=${ASHA}&form=edit`);
    const fields = await form('Edit employee');

    await user.clear(fields.getByLabelText('Full name *'));
    await user.type(fields.getByLabelText('Full name *'), 'Asha Iyer');
    await user.click(fields.getByRole('button', { name: 'Save changes' }));

    await waitFor(() =>
      expect(api.writes()).toEqual([{ request: PATCH_ASHA, body: { fullName: 'Asha Iyer' } }]),
    );
  });

  it('closes without a request when nothing changed', async () => {
    const user = renderApp(`/people?employee=${ASHA}&form=edit`);
    const fields = await form('Edit employee');

    await user.click(fields.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(address()).not.toHaveTextContent('form=edit'));
    expect(api.writes()).toEqual([]);
  });

  it('sends the country and the new salary together (S5)', async () => {
    api.answer(PATCH_ASHA, () => Response.json(employeeDetail({ country: 'US' })));
    const user = renderApp(`/people?employee=${ASHA}&form=edit`);
    const fields = await form('Edit employee');

    await user.selectOptions(fields.getByLabelText('Country *'), 'United States');
    await user.type(fields.getByLabelText('Gross annual salary *'), '120,000');
    await user.click(fields.getByRole('button', { name: 'Save changes' }));

    await waitFor(() =>
      expect(api.writes()).toEqual([
        { request: PATCH_ASHA, body: { country: 'US', salary: 120_000 } },
      ]),
    );
  });

  it('shows the saved values on the card, asks for the employee again and says it was saved', async () => {
    const user = renderApp(`/people?employee=${ASHA}&form=edit`);
    const fields = await form('Edit employee');
    api.answer(PATCH_ASHA, () => {
      api.answer(`/api/employees/${ASHA}`, () =>
        Response.json(employeeDetail({ fullName: 'Asha Iyer' })),
      );
      return Response.json(employeeDetail({ fullName: 'Asha Iyer' }));
    });

    await user.clear(fields.getByLabelText('Full name *'));
    await user.type(fields.getByLabelText('Full name *'), 'Asha Iyer');
    await user.click(fields.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('heading', { name: 'Asha Iyer' })).toBeInTheDocument();
    expect(await screen.findByRole('status', { name: 'Notification' })).toHaveTextContent(
      'Asha Iyer saved',
    );
    expect(api.requestsTo(`/api/employees/${ASHA}`)).toHaveLength(2);
    expect(address()).not.toHaveTextContent('form=');
  });
});

describe('the browser history around a save', () => {
  it('does not bring the edit form back when the browser goes back after saving', async () => {
    api.answer(PATCH_ASHA, () => Response.json(employeeDetail({ fullName: 'Asha Iyer' })));
    const user = renderApp(`/people?employee=${ASHA}`);
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    const fields = await form('Edit employee');
    await user.type(fields.getByLabelText('Full name *'), 'x');
    await user.click(fields.getByRole('button', { name: 'Save changes' }));
    await screen.findByRole('status', { name: 'Notification' });

    await user.click(screen.getByRole('button', { name: 'Browser back' }));

    expect(address()).not.toHaveTextContent('form=');
  });
});

describe('saving a new employee', () => {
  it('sends every field with POST, never the department, currency, id or code', async () => {
    api.answer('POST /api/employees', () => created());
    const user = renderApp('/people?form=add');
    const fields = await form('Add employee');

    await fillNewEmployee(user, fields);
    await user.click(fields.getByRole('button', { name: 'Save employee' }));

    await waitFor(() =>
      expect(api.writes()).toEqual([{ request: 'POST /api/employees', body: newEmployeeBody }]),
    );
  });

  it('shows "Saving", disables the button and sends once however often it is chosen', async () => {
    api.answer('POST /api/employees', () => new Promise(() => {}));
    const user = renderApp('/people?form=add');
    const fields = await form('Add employee');
    await fillNewEmployee(user, fields);

    await user.click(fields.getByRole('button', { name: 'Save employee' }));

    const saving = await fields.findByRole('button', { name: 'Saving' });
    expect(saving).toBeDisabled();
    await user.click(saving);
    expect(api.writes()).toHaveLength(1);
  });

  it('closes, refreshes the list and says it was added, with a View button that opens the card', async () => {
    api.answer('POST /api/employees', () => created());
    const user = renderApp('/people?form=add');
    const fields = await form('Add employee');
    await fillNewEmployee(user, fields);
    const listRequests = api.requestsTo('/api/employees').length;

    await user.click(fields.getByRole('button', { name: 'Save employee' }));

    const toast = await screen.findByRole('status', { name: 'Notification' });
    expect(toast).toHaveTextContent('Meera Nair added');
    await waitFor(() => expect(address()).not.toHaveTextContent('form='));
    await waitFor(() =>
      expect(api.requestsTo('/api/employees').length).toBeGreaterThan(listRequests),
    );

    await user.click(within(toast).getByRole('button', { name: 'View' }));

    expect(address()).toHaveTextContent('employee=new-id');
  });
});

describe('the View button of the added toast', () => {
  it('opens the new employee and keeps the search typed since the toast appeared', async () => {
    api.answer('POST /api/employees', () => created());
    const user = renderApp('/people?form=add');
    const fields = await form('Add employee');
    await fillNewEmployee(user, fields);
    await user.click(fields.getByRole('button', { name: 'Save employee' }));
    const toast = await screen.findByRole('status', { name: 'Notification' });
    await user.type(screen.getByRole('searchbox', { name: 'Search employees' }), 'zz');
    await waitFor(() => expect(address()).toHaveTextContent('search=zz'));

    await user.click(within(toast).getByRole('button', { name: 'View' }));

    expect(address()).toHaveTextContent('search=zz');
    expect(address()).toHaveTextContent('employee=new-id');
  });
});

describe('when saving fails', () => {
  it('shows each message under its field, marks the field and focuses the first one in error', async () => {
    api.answer('POST /api/employees', () =>
      Response.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid',
            details: [
              { field: 'salary', message: 'Salary must be more than 0.' },
              { field: 'fullName', message: 'Full name needs at least 2 characters.' },
            ],
          },
        },
        { status: 400 },
      ),
    );
    const user = renderApp('/people?form=add');
    const fields = await form('Add employee');
    await fillNewEmployee(user, fields);

    await user.click(fields.getByRole('button', { name: 'Save employee' }));

    const name = fields.getByLabelText('Full name *');
    const salary = fields.getByLabelText('Gross annual salary *');
    expect(await fields.findByText('Full name needs at least 2 characters.')).toBeInTheDocument();
    expect(fields.getByText('Salary must be more than 0.')).toBeInTheDocument();
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAccessibleDescription('Full name needs at least 2 characters.');
    expect(salary).toHaveAccessibleDescription(/Salary must be more than 0\./);
    expect(name).toHaveFocus();
  });

  it('says the email belongs to another employee on a conflict', async () => {
    api.answer('POST /api/employees', () =>
      Response.json(
        {
          error: {
            code: 'CONFLICT',
            message: 'Duplicate',
            details: [{ field: 'email', message: 'Already used' }],
          },
        },
        { status: 409 },
      ),
    );
    const user = renderApp('/people?form=add');
    const fields = await form('Add employee');
    await fillNewEmployee(user, fields);

    await user.click(fields.getByRole('button', { name: 'Save employee' }));

    expect(
      await fields.findByText('This email already belongs to another employee.'),
    ).toBeInTheDocument();
    expect(fields.getByLabelText('Work email *')).toHaveAttribute('aria-invalid', 'true');
  });

  it('keeps the form filled and offers Retry in a toast when the server does not answer', async () => {
    api.answer('POST /api/employees', () => {
      throw new TypeError('Failed to fetch');
    });
    const user = renderApp('/people?form=add');
    const fields = await form('Add employee');
    await fillNewEmployee(user, fields);

    await user.click(fields.getByRole('button', { name: 'Save employee' }));

    const toast = await screen.findByRole('alert', { name: 'Notification' });
    expect(toast).toHaveTextContent('Could not save');
    expect(toast).toHaveTextContent('Your changes are kept. Check the connection.');
    expect(fields.getByLabelText('Full name *')).toHaveValue('Meera Nair');

    api.answer('POST /api/employees', () => created());
    await user.click(within(toast).getByRole('button', { name: 'Retry' }));

    expect(await screen.findByRole('status', { name: 'Notification' })).toHaveTextContent(
      'Meera Nair added',
    );
    expect(api.writes()).toHaveLength(2);
  });

  it('offers Retry in a toast when the server answers with an error and no field to blame', async () => {
    api.answer('POST /api/employees', () =>
      Response.json(
        { error: { code: 'INTERNAL_ERROR', message: 'Something broke', details: [] } },
        { status: 500 },
      ),
    );
    const user = renderApp('/people?form=add');
    const fields = await form('Add employee');
    await fillNewEmployee(user, fields);

    await user.click(fields.getByRole('button', { name: 'Save employee' }));

    const toast = await screen.findByRole('alert', { name: 'Notification' });
    expect(toast).toHaveTextContent('Could not save');
    expect(toast).toHaveTextContent('Your changes are kept. Try again in a moment.');
    expect(fields.getByLabelText('Full name *')).toHaveValue('Meera Nair');
    expect(fields.getByRole('button', { name: 'Save employee' })).toBeEnabled();
  });

  it('offers Retry in a toast when the API blames a field the form does not have', async () => {
    api.answer(PATCH_ASHA, () =>
      Response.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid',
            details: [{ field: 'body', message: 'Nothing to update' }],
          },
        },
        { status: 400 },
      ),
    );
    const user = renderApp(`/people?employee=${ASHA}&form=edit`);
    const fields = await form('Edit employee');
    await user.type(fields.getByLabelText('Full name *'), ' Jr');

    await user.click(fields.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert', { name: 'Notification' })).toHaveTextContent(
      'Could not save',
    );
  });

  it('says the employee no longer exists in place of the form when the edit finds nobody', async () => {
    api.answer(PATCH_ASHA, () =>
      Response.json(
        { error: { code: 'NOT_FOUND', message: 'None', details: [] } },
        { status: 404 },
      ),
    );
    const user = renderApp(`/people?employee=${ASHA}&form=edit`);
    const fields = await form('Edit employee');
    await user.type(fields.getByLabelText('Full name *'), ' Jr');

    await user.click(fields.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('This employee no longer exists')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Edit employee' })).not.toBeInTheDocument();
  });
});

describe('leaving the form', () => {
  it('closes at once on Cancel when nothing changed', async () => {
    const user = renderApp('/people?form=add');
    const fields = await form('Add employee');

    await user.click(fields.getByRole('button', { name: 'Cancel' }));

    expect(address()).not.toHaveTextContent('form=');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('asks "Discard changes?" when a field changed, and Discard closes the form', async () => {
    const user = renderApp('/people?form=add');
    const fields = await form('Add employee');
    await user.type(fields.getByLabelText('Full name *'), 'Meera');

    await user.click(fields.getByRole('button', { name: 'Close form' }));

    const dialog = await screen.findByRole('alertdialog', { name: 'Discard changes?' });
    await user.click(within(dialog).getByRole('button', { name: 'Discard' }));

    expect(address()).not.toHaveTextContent('form=');
  });

  it('keeps the form and what was typed on "Keep editing"', async () => {
    const user = renderApp('/people?form=add');
    const fields = await form('Add employee');
    await user.type(fields.getByLabelText('Full name *'), 'Meera');
    await user.click(fields.getByRole('button', { name: 'Cancel' }));

    const dialog = await screen.findByRole('alertdialog', { name: 'Discard changes?' });
    await user.click(within(dialog).getByRole('button', { name: 'Keep editing' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(fields.getByLabelText('Full name *')).toHaveValue('Meera');
  });
});
