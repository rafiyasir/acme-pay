import { describe, expect, it } from 'vitest';
import { place, placeBetween } from './scale';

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
