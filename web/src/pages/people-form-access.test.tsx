import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi } from '../test/fake-api';
import { renderApp } from '../test/render-app';

const ASHA = '0b0c8f4e-0000-4000-8000-000000000001';
const address = () => screen.getByLabelText('Current address');

beforeEach(() => {
  fakeApi();
});

describe('the form for keyboards and screen readers', () => {
  it('is a form named after what it does', async () => {
    renderApp('/people?form=add');

    expect(await screen.findByRole('form', { name: 'Add employee' })).toBeInTheDocument();
  });

  it('gives every control a label', async () => {
    renderApp('/people?form=add');
    const form = await screen.findByRole('form', { name: 'Add employee' });

    const controls = form.querySelectorAll('input:not([type=radio]), select');

    expect(controls).toHaveLength(7);
    for (const control of controls) {
      expect(control).toHaveAccessibleName();
    }
  });

  it('closes on Escape when nothing was typed, and asks first when something was', async () => {
    const user = renderApp('/people?form=add');
    const name = await screen.findByLabelText('Full name *');

    await user.click(name);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(address()).not.toHaveTextContent('form=add'));

    await user.click(screen.getByRole('button', { name: 'Add employee' }));
    await user.type(await screen.findByLabelText('Full name *'), 'Meera');
    await user.keyboard('{Escape}');

    expect(
      await screen.findByRole('alertdialog', { name: 'Discard changes?' }),
    ).toBeInTheDocument();
    expect(address()).toHaveTextContent('form=add');
  });

  it('returns the focus to the add button when the add form closes', async () => {
    const user = renderApp('/people');
    await user.click(screen.getByRole('button', { name: 'Add employee' }));
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Add employee' })).toHaveFocus());
  });

  it('returns the focus to the Edit button of the card when the edit form closes', async () => {
    const user = renderApp(`/people?employee=${ASHA}`);
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit' })).toHaveFocus());
  });
});

describe('the form on a narrow screen', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(width < 640px)',
      addEventListener() {},
      removeEventListener() {},
    }));
  });

  it('fills a sheet with every field and a Save bar that stays in view', async () => {
    const user = renderApp('/people');

    await user.click(screen.getByRole('button', { name: 'Add employee' }));

    const sheet = await screen.findByRole('dialog', { name: 'Add employee' });
    for (const label of ['Hire date *', 'Gross annual salary *', 'Full name *']) {
      expect(await within(sheet).findByLabelText(label)).toBeInTheDocument();
    }
    expect(
      within(sheet).getByRole('radiogroup', { name: 'Employment type *' }),
    ).toBeInTheDocument();
    const saveBar = within(sheet).getByRole('button', { name: 'Save employee' }).parentElement;
    expect(saveBar).toHaveClass('sticky');
    expect(within(saveBar!).getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  it('asks before an Escape throws away what was typed', async () => {
    const user = renderApp('/people?form=add');
    await user.type(await screen.findByLabelText('Full name *'), 'Meera');

    await user.keyboard('{Escape}');

    expect(
      await screen.findByRole('alertdialog', { name: 'Discard changes?' }),
    ).toBeInTheDocument();
    expect(address()).toHaveTextContent('form=add');
  });
});
