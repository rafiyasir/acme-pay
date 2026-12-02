import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { markSaved } from '../lib/fresh-after-save';
import { fakeApi } from '../test/fake-api';
import { fetchPayBands, fetchPayGroup } from './pay-bands';

let api: ReturnType<typeof fakeApi>;

beforeEach(() => {
  api = fakeApi();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-02T10:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

async function askBoth() {
  await fetchPayBands();
  await fetchPayGroup('IN', 'Software Engineer');
}

describe('asking for the pay bands and a group', () => {
  it('lets the browser use its saved copy normally', async () => {
    await askBoth();

    expect(api.cacheModesTo('/api/pay-bands')).toEqual([undefined]);
    expect(api.cacheModesTo('/api/pay-bands/group')).toEqual([undefined]);
  });

  it('asks the server again for 60 seconds after a save, then goes back to the saved copy', async () => {
    markSaved();

    await askBoth();
    vi.advanceTimersByTime(59_000);
    await askBoth();
    vi.advanceTimersByTime(2_000);
    await askBoth();

    expect(api.cacheModesTo('/api/pay-bands')).toEqual(['no-cache', 'no-cache', undefined]);
    expect(api.cacheModesTo('/api/pay-bands/group')).toEqual(['no-cache', 'no-cache', undefined]);
  });
});
