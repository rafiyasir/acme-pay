import { describe, expect, it } from 'vitest';
import { readConfig } from './config';

describe('web config', () => {
  it('rejects a missing VITE_API_URL with a message that names the variable', () => {
    expect(() => readConfig({})).toThrow(/VITE_API_URL/);
  });

  it.each(['localhost:3000', 'ftp://api.example.com', ''])(
    'rejects "%s" because it is not an http or https URL',
    (value) => {
      expect(() => readConfig({ VITE_API_URL: value })).toThrow(/VITE_API_URL/);
    },
  );

  it('removes a trailing slash from the API address', () => {
    const config = readConfig({ VITE_API_URL: 'https://api.example.com/' });

    expect(config.apiUrl).toBe('https://api.example.com');
  });
});
