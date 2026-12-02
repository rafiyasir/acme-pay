import { describe, expect, it } from 'vitest';
import { createQueryClient } from './query-client';

describe('the query client', () => {
  it('keeps an answer fresh for 30 seconds and in memory for 10 minutes', () => {
    const options = createQueryClient().getDefaultOptions().queries;

    expect(options?.staleTime).toBe(30_000);
    expect(options?.gcTime).toBe(600_000);
  });
});
