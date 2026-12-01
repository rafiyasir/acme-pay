import { describe, expect, it } from 'vitest';
import { readConfig } from './config';

describe('web config', () => {
  it('rejects a missing VITE_API_URL with a message that names the variable', () => {
    expect(() => readConfig({})).toThrow(/VITE_API_URL/);
  });
});
