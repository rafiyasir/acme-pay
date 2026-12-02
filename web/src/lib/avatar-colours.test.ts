import { describe, expect, it } from 'vitest';
import { AVATAR_COLOURS } from './avatar-colours';

const INK = '#2b2b2b';

// WCAG relative luminance of a #rrggbb colour.
function luminance(hex: string) {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
}

function contrast(first: string, second: string) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter! + 0.05) / (darker! + 0.05);
}

describe('the avatar colours', () => {
  it.each(AVATAR_COLOURS)('keep ink initials readable on $className', ({ hex }) => {
    expect(contrast(INK, hex)).toBeGreaterThanOrEqual(4.5);
  });
});
