import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { App } from '../app';
import { createQueryClient } from '../lib/query-client';

// The address bar and the back button, which a memory router does not show.
function Browser() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <>
      <output aria-label="Current address">{location.pathname + location.search}</output>
      <button type="button" onClick={() => navigate(-1)}>
        Browser back
      </button>
    </>
  );
}

// Takes the history, oldest first. The app opens on the last address.
export function renderApp(...history: string[]) {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={history.length ? history : ['/people']}>
        <App />
        <Browser />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}
