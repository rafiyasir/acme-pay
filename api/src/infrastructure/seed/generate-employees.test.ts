import { describe, expect, it } from 'vitest';
import { generateEmployees } from './generate-employees.js';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// Generating is deterministic, so most tests can share one run.
const employees = generateEmployees();

describe('generateEmployees', () => {
  it('generates exactly 10,000 employees', () => {
    expect(employees).toHaveLength(10_000);
  });

  it('gives identical employees on every run, ids included', () => {
    expect(generateEmployees()).toEqual(employees);
  });

  it('gives every employee a different UUID', () => {
    const ids = employees.map((employee) => employee.id);

    expect(ids.every((id) => UUID_V4.test(id))).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
