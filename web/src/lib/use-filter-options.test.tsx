import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi } from '../test/fake-api';
import { NO_FILTERS } from './people-params';
import { createQueryClient } from './query-client';
import { useFilterOptions } from './use-filter-options';

beforeEach(() => {
  fakeApi();
});

describe('the filter options', () => {
  it('keep showing the last counts while the counts for a changed filter load', async () => {
    const client = createQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result, rerender } = renderHook(({ filters }) => useFilterOptions(filters), {
      wrapper,
      initialProps: { filters: NO_FILTERS },
    });
    await waitFor(() => expect(result.current.data).toBeDefined());

    rerender({ filters: { ...NO_FILTERS, country: ['IN'] } });

    expect(result.current.data).toBeDefined();
    expect(result.current.isPlaceholderData).toBe(true);
  });
});
