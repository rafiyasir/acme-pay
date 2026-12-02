// Where a value sits on a scale from 0 to `top`, as a percentage. Only for drawing.
export function place(value: number, top: number) {
  return Math.min(100, Math.max(0, (value / top) * 100));
}

// Where a value sits between `low` and `high`, as a percentage. For a scale that does not start at 0.
export function placeBetween(value: number, low: number, high: number) {
  if (high === low) {
    return 50;
  }
  return Math.min(100, Math.max(0, ((value - low) / (high - low)) * 100));
}

const NICE_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8];

// An axis of `intervals` equal steps that covers low to high and starts and ends on tidy numbers
// (like 8, 14, 20, 26, 32 lakh), as the design shows. The start is rounded down to the size of a
// step's tenth, so a range far above 0 does not start at 0.
export function niceAxis(low: number, high: number, intervals = 4) {
  const rawStep = (high - low) / intervals;
  if (rawStep <= 0) {
    return { start: low, step: 1 };
  }
  for (let power = 10 ** Math.floor(Math.log10(rawStep)); ; power *= 10) {
    for (const mantissa of NICE_STEPS) {
      const step = mantissa * power;
      const start = Math.floor(low / power) * power;
      if (start + intervals * step >= high) {
        return { start, step };
      }
    }
  }
}
