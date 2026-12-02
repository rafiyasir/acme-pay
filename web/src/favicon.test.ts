import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Tests run from the web folder.
const read = (path: string) => readFileSync(join(process.cwd(), path));
const text = (path: string) => read(path).toString('utf-8');

// The width and height a PNG file says it has.
function pngSize(path: string) {
  const bytes = read(path);
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
}

describe('index.html', () => {
  const html = text('index.html');

  it('links the favicon, the Apple touch icon and the manifest', () => {
    expect(html).toContain('<link rel="icon" href="/favicon.svg" type="image/svg+xml" />');
    expect(html).toContain('<link rel="icon" href="/favicon.ico" sizes="48x48" />');
    expect(html).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png" />');
    expect(html).toContain('<link rel="manifest" href="/site.webmanifest" />');
  });

  it('colours the browser bar like the logo circle', () => {
    expect(html).toContain('<meta name="theme-color" content="#D4F36B" />');
  });
});

describe('the icon files', () => {
  it('draws the logo as shapes, with no text that needs a font', () => {
    const svg = text('public/favicon.svg');

    expect(svg).toContain('#D4F36B');
    expect(svg).toContain('#2B2B2B');
    expect(svg).not.toContain('<text');
  });

  it.each([
    ['public/apple-touch-icon.png', 180],
    ['public/icon-192.png', 192],
    ['public/icon-512.png', 512],
  ])('%s is a square PNG of %i pixels', (path, size) => {
    expect(pngSize(path)).toEqual([size, size]);
  });

  it('favicon.ico holds 16, 32 and 48 pixel images', () => {
    const bytes = read('public/favicon.ico');

    expect(bytes.readUInt16LE(2)).toBe(1);
    const count = bytes.readUInt16LE(4);
    const sizes = Array.from({ length: count }, (_, index) => bytes[6 + index * 16]);
    expect(sizes).toEqual([16, 32, 48]);
  });

  it('the manifest names the app and lists the two icons', () => {
    const manifest = JSON.parse(text('public/site.webmanifest'));

    expect(manifest.name).toBe('acme pay');
    expect(manifest.icons).toEqual([
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ]);
    expect(manifest.theme_color).toBe('#D4F36B');
  });
});
