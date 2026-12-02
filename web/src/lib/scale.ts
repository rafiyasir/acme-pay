// Where a value sits on a scale from 0 to `top`, as a percentage. Only for drawing.
export function place(value: number, top: number) {
  return Math.min(100, Math.max(0, (value / top) * 100));
}
