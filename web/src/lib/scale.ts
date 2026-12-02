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
