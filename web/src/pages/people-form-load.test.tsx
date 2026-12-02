import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeApi } from '../test/fake-api';
import { renderApp } from '../test/render-app';

// The form is its own file that loads when it is first needed. The first load fails, like a
// connection that dropped, and later ones work.
const counter = vi.hoisted(() => ({ loads: 0 }));
vi.mock('@/components/employee-form', async (importOriginal) => {
  counter.loads += 1;
  if (counter.loads === 1) {
    throw new Error('Failed to fetch dynamically imported module');
  }
  return importOriginal();
});

beforeEach(() => {
  fakeApi();
  // React reports the failure it hands to the boundary.
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('when the form file does not load', () => {
  it('shows an error with "Try again" instead of a blank page, and Try again loads the form', async () => {
    const user = renderApp('/people?form=add');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not load the form');
    expect(screen.getByRole('heading', { name: 'People' })).toBeInTheDocument();

    await user.click(within(alert).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Add employee' })).toBeInTheDocument();
    expect(counter.loads).toBeGreaterThan(1);
  });
});
