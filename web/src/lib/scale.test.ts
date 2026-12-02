import { describe, expect, it } from 'vitest';
import { niceAxis, place, placeBetween } from './scale';

describe('place', () => {
  it('gives the share of the top, as a percentage', () => {
    expect(place(500, 2000)).toBe(25);
  });

  it('keeps a value past the top at 100%', () => {
    expect(place(2500, 2000)).toBe(100);
  });

  it('keeps a value below zero at 0%', () => {
    expect(place(-10, 2000)).toBe(0);
  });
});

describe('placeBetween', () => {
  it('gives the share of the way from low to high, as a percentage', () => {
    expect(placeBetween(150, 100, 300)).toBe(25);
  });

  it('keeps a value outside the scale on its nearest end', () => {
    expect(placeBetween(50, 100, 300)).toBe(0);
    expect(placeBetween(400, 100, 300)).toBe(100);
  });

  it('puts everything in the middle when low and high are the same', () => {
    expect(placeBetween(100, 100, 100)).toBe(50);
  });
});

describe('niceAxis', () => {
  it('starts and ends on tidy numbers, in four equal steps that cover the range', () => {
    expect(niceAxis(813_600, 3_146_400)).toEqual({ start: 800_000, step: 600_000 });
  });

  it('does not start at 0 when the range sits far above it', () => {
    expect(niceAxis(120_000, 150_000).start).toBeGreaterThan(0);
  });

  it('always covers the whole range', () => {
    for (const [low, high] of [
      [1, 2],
      [95_000, 410_000],
      [0, 7],
      [2_200_000, 4_700_000],
    ]) {
      const { start, step } = niceAxis(low!, high!);
      expect(start).toBeLessThanOrEqual(low!);
      expect(start + 4 * step).toBeGreaterThanOrEqual(high!);
    }
  });
});
