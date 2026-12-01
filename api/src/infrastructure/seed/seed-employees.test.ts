import { inspect } from 'node:util';
import { describe, expect, it } from 'vitest';
import { databaseHost } from './seed-employees.js';

function errorFrom(url: string) {
  try {
    databaseHost(url);
  } catch (error) {
    return error;
  }
  throw new Error('Expected the URL to be rejected');
}

describe('databaseHost', () => {
  it('gives only the host, without the user or password', () => {
    const host = databaseHost('postgresql://user:secret@db.example:5432/app?sslmode=require');

    expect(host).toBe('db.example:5432');
  });

  it.each([
    'postgresql://user:secret@bad host/app',
    // An unencoded # ends the address early, so part of the password would pass as the host.
    'postgresql://user:1234#secret@db.example/app',
    'secret',
  ])('rejects a malformed URL without repeating any of it: %s', (url) => {
    const printed = inspect(errorFrom(url));

    expect(printed).toContain('DATABASE_URL is not a valid database URL');
    expect(printed).not.toMatch(/secret|1234/);
  });
});
