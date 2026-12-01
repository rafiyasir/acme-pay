import { describe, expect, it } from 'vitest';
import { generateEmployees } from './generate-employees.js';

describe('generateEmployees', () => {
  it('generates exactly 10,000 employees', () => {
    expect(generateEmployees()).toHaveLength(10_000);
  });

  it('gives identical employees on every run, ids included', () => {
    expect(generateEmployees()).toEqual(generateEmployees());
  });
});
