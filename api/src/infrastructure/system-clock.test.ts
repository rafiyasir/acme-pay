import { afterEach, describe, expect, it, vi } from 'vitest';
import { SystemClock } from './system-clock.js';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('SystemClock', () => {
  it('returns the UTC date even when the local date is already the next day', () => {
    vi.stubEnv('TZ', 'Asia/Kolkata');
    // 23:30 UTC on 30 November is 05:00 on 1 December in India.
    vi.useFakeTimers({ now: new Date('2026-11-30T23:30:00Z') });

    expect(new SystemClock().today()).toBe('2026-11-30');
  });
});
