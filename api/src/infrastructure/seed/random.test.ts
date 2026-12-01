import { describe, expect, it } from 'vitest';
import { createRandom } from './random.js';

function take(count: number, random: () => number) {
  return Array.from({ length: count }, random);
}

describe('createRandom', () => {
  it('gives the same sequence for the same seed, from 0 up to but not including 1', () => {
    const first = take(1000, createRandom(42));
    const second = take(1000, createRandom(42));

    expect(second).toEqual(first);
    expect(new Set(first).size).toBeGreaterThan(990);
    expect(first.every((value) => value >= 0 && value < 1)).toBe(true);
  });
});
