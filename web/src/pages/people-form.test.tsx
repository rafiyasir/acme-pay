import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi, referenceData } from '../test/fake-api';
import { renderApp } from '../test/render-app';

let api: ReturnType<typeof fakeApi>;

beforeEach(() => {
  api = fakeApi();
});

const address = () => screen.getByLabelText('Current address');
const ASHA = '0b0c8f4e-0000-4000-8000-000000000001';

// The form that is open, once its fields have loaded.
async function form(name: 'Add employee' | 'Edit employee') {
  const heading = await screen.findByRole('heading', { name });
  return within(heading.closest('form')!);
}

describe('opening the form', () => {
  it('opens an empty "Add employee" form from the add button and puts form=add in the URL', async () => {
    const user = renderApp('/people');

    await user.click(screen.getByRole('button', { name: 'Add employee' }));

    const fields = await form('Add employee');
    expect(address()).toHaveTextContent('/people?form=add');
    expect(fields.getByLabelText('Full name *')).toHaveValue('');
    expect(fields.getByLabelText('Work email *')).toHaveValue('');
    expect(fields.getByLabelText('Job title *')).toHaveValue('');
    expect(fields.getByLabelText('Country *')).toHaveValue('');
    expect(fields.getByLabelText('Hire date *')).toHaveValue('');
    expect(fields.getByLabelText('Gross annual salary *')).toHaveValue('');
    expect(fields.getByText(/fields marked \* are required/)).toBeInTheDocument();
  });

  it('opens "Edit employee" prefilled, with the employee code', async () => {
    const user = renderApp(`/people?employee=${ASHA}`);

    await user.click(await screen.findByRole('button', { name: 'Edit' }));

    const fields = await form('Edit employee');
    expect(address()).toHaveTextContent(`/people?employee=${ASHA}&form=edit`);
    expect(fields.getByText(/EMP-00001/)).toBeInTheDocument();
    expect(fields.getByLabelText('Full name *')).toHaveValue('Asha Rao');
    expect(fields.getByLabelText('Work email *')).toHaveValue('asha.rao@acme.example');
    expect(fields.getByLabelText('Job title *')).toHaveValue('Software Engineer');
    expect(fields.getByLabelText('Country *')).toHaveValue('IN');
    expect(fields.getByLabelText('Hire date *')).toHaveValue('2024-03-14');
    expect(fields.getByLabelText('Gross annual salary *')).toHaveValue('18,40,000');
  });

  it('opens the edit form from the ↗ button on the card', async () => {
    const user = renderApp(`/people?employee=${ASHA}`);

    await user.click(await screen.findByRole('button', { name: 'Open edit form' }));

    expect(await form('Edit employee')).toBeDefined();
  });

  it('opens the form from a URL with form=add', async () => {
    renderApp('/people?form=add');
    expect(await form('Add employee')).toBeDefined();
  });
});

describe('when the lists of the form do not load', () => {
  it('says so, and "Try again" loads them', async () => {
    api.answer('/api/reference-data', () => new Response('', { status: 500 }));
    const user = renderApp('/people?form=add');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not load the form');

    api.answer('/api/reference-data', () => Response.json(referenceData));
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));

    expect(await form('Add employee')).toBeDefined();
    // The background request of People, the form, and Try again.
    expect(api.requestsTo('/api/reference-data')).toHaveLength(3);
  });
});

describe('an employee who is gone', () => {
  it('says the employee no longer exists in place of the edit form, and goes back to people', async () => {
    api.answer(`/api/employees/${ASHA}`, () =>
      Response.json(
        { error: { code: 'NOT_FOUND', message: 'None', details: [] } },
        { status: 404 },
      ),
    );
    const user = renderApp(`/people?search=rao&employee=${ASHA}&form=edit`);

    expect(await screen.findByText('This employee no longer exists')).toBeInTheDocument();
    expect(screen.queryByText('Could not load the form')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back to people' }));

    await waitFor(() => expect(address()).toHaveTextContent('/people?search=rao'));
    expect(address()).not.toHaveTextContent('employee=');
    expect(address()).not.toHaveTextContent('form=');
  });
});

describe('the fields', () => {
  it('lists the job titles and countries of the reference data, with country names', async () => {
    renderApp('/people?form=add');
    const fields = await form('Add employee');

    const titles = within(fields.getByLabelText('Job title *')).getAllByRole('option');
    const countries = within(fields.getByLabelText('Country *')).getAllByRole('option');

    expect(titles.map((option) => option.textContent)).toEqual([
      'Select a job title',
      ...referenceData.jobTitles.map((title) => title.name),
    ]);
    expect(countries.map((option) => option.textContent)).toEqual([
      'Select a country',
      'India',
      'United States',
      'United Kingdom',
      'Germany',
      'Canada',
      'Singapore',
    ]);
    expect(api.requestsTo('/api/reference-data')).toHaveLength(1);
  });

  it('shows the department as read-only and follows the job title (E4)', async () => {
    const user = renderApp('/people?form=add');
    const fields = await form('Add employee');
    const department = fields.getByLabelText('Department *');

    expect(department).toHaveAttribute('readonly');
    expect(department).toHaveValue('');

    await user.selectOptions(fields.getByLabelText('Job title *'), 'Product Manager');
    expect(department).toHaveValue('Product');

    await user.selectOptions(fields.getByLabelText('Job title *'), 'Sales Executive');
    expect(department).toHaveValue('Sales');
  });

  it('locks the currency to the country, with Indian grouping for INR (S2, DP1)', async () => {
    const user = renderApp(`/people?employee=${ASHA}&form=edit`);
    const fields = await form('Edit employee');

    expect(fields.getByText('INR')).toBeInTheDocument();
    expect(fields.getByLabelText('Gross annual salary *')).toHaveValue('18,40,000');

    await user.selectOptions(fields.getByLabelText('Country *'), 'Germany');
    expect(fields.getByText('EUR')).toBeInTheDocument();
  });

  it('writes the employment type as three pills, with the current one selected', async () => {
    renderApp(`/people?employee=${ASHA}&form=edit`);
    const fields = await form('Edit employee');

    const group = fields.getByRole('radiogroup', { name: 'Employment type *' });

    expect(
      within(group)
        .getAllByRole('radio')
        .map((radio) => radio.closest('label')?.textContent),
    ).toEqual(['Full-time', 'Part-time', 'Contractor']);
    expect(within(group).getByRole('radio', { name: 'Full-time' })).toBeChecked();
  });
});

describe('changing the country (S5)', () => {
  it('empties the salary, shows the new currency and explains that nothing is converted', async () => {
    const user = renderApp(`/people?employee=${ASHA}&form=edit`);
    const fields = await form('Edit employee');

    await user.selectOptions(fields.getByLabelText('Country *'), 'United States');

    expect(fields.getByLabelText('Gross annual salary *')).toHaveValue('');
    expect(fields.getByText('USD')).toBeInTheDocument();
    expect(
      fields.getByText(
        'Country changed from India. Enter the salary in USD; amounts are never converted.',
      ),
    ).toBeInTheDocument();
  });

  it('blocks saving a changed country with no salary, with the message on the salary field', async () => {
    const user = renderApp(`/people?employee=${ASHA}&form=edit`);
    const fields = await form('Edit employee');
    await user.selectOptions(fields.getByLabelText('Country *'), 'United States');

    await user.click(fields.getByRole('button', { name: 'Save changes' }));

    const salary = fields.getByLabelText('Gross annual salary *');
    expect(salary).toHaveAttribute('aria-invalid', 'true');
    expect(await fields.findByText('Enter the salary in USD.')).toBeInTheDocument();
    expect(api.writes()).toEqual([]);
  });

  it('restores the original salary when the original country is chosen again', async () => {
    const user = renderApp(`/people?employee=${ASHA}&form=edit`);
    const fields = await form('Edit employee');
    await user.selectOptions(fields.getByLabelText('Country *'), 'United States');

    await user.selectOptions(fields.getByLabelText('Country *'), 'India');

    await waitFor(() =>
      expect(fields.getByLabelText('Gross annual salary *')).toHaveValue('18,40,000'),
    );
    expect(fields.queryByText(/Country changed from/)).not.toBeInTheDocument();
  });
});
