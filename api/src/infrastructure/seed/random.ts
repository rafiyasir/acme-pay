// Math.random cannot be seeded, so this is mulberry32: a small, well-known generator.
// The same seed always gives the same numbers (SD1).
export function createRandom(seed: number) {
  let state = seed;

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    // Divides an unsigned 32-bit number by 2^32, so the result stays below 1.
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
