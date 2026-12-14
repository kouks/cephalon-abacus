import { describe, expect, it } from 'vitest';

import { changesFrom, withChanges } from './linkFormat';

const BASE = { a: 1, b: { c: [1, 2], d: 'x' }, e: true };

/** The base without its `e`. */
const LACKING = { a: 1, b: { c: [1, 2], d: 'x' } };

describe('what a value changes from a base (ABA-403)', () => {
  it('is nothing where they are the same, and an object’s keys that differ', () => {
    expect(changesFrom(BASE, BASE)).toBeUndefined();
    expect(changesFrom({ ...BASE, b: { ...BASE.b, d: 'y' } }, BASE)).toEqual({ b: { d: 'y' } });
  });

  it('writes an array whole, a new key whole, and a key the value lacks as null', () => {
    const value = { ...LACKING, b: { ...BASE.b, c: [1, 3] }, f: { g: 1 } };
    expect(changesFrom(value, BASE)).toEqual({ b: { c: [1, 3] }, e: null, f: { g: 1 } });
  });

  it('gives the value again laid over the base', () => {
    for (const value of [BASE, { ...LACKING, f: [{ g: 1 }] }, { ...BASE, b: 'flat' }]) {
      expect(withChanges(BASE, changesFrom(value, BASE))).toEqual(value);
    }
  });
});
