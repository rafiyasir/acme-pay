import { describe, expect, it } from 'vitest';
import { place } from './scale';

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
