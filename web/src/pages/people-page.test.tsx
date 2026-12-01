import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi } from '../test/fake-api';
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
});
