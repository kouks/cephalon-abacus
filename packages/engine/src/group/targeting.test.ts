import { describe, expect, it } from 'vitest';

import type { Candidate } from './targeting';
import { nextTarget } from './targeting';

type As = { readonly role?: Candidate['role']; readonly isAlive?: boolean };

const at = (x: number, y: number, { role = 'fodder', isAlive = true }: As = {}) => ({
  place: { x, y },
  role,
  isAlive,
});

describe('value targeting', () => {
  const value = { rule: 'value' } as const;

  it('takes an Eximus first, then a heavy, then the nearest of the rest', () => {
    const group = [at(0, 5), at(0, 20, { role: 'heavy' }), at(0, 30, { role: 'eximus' }), at(0, 4)];
    expect(nextTarget(group, value)).toBe(2);
    expect(nextTarget(group.with(2, at(0, 30, { role: 'eximus', isAlive: false })), value)).toBe(1);
    expect(nextTarget([at(0, 5), at(1, 3), at(0, 8)], value)).toBe(1);
  });

  it('takes the earlier of two as near', () => {
    expect(nextTarget([at(3, 4), at(-3, 4), at(0, 5)], value)).toBe(0);
  });

  it('takes none once all have died', () => {
    expect(nextTarget([at(0, 5, { isAlive: false })], value)).toBeUndefined();
  });
});

describe('density targeting', () => {
  const density = { rule: 'density', radius: 1.5 } as const;

  it('takes the enemy with the most others alive within the radius', () => {
    const row = [at(10, 10), at(11, 10), at(12, 10)];
    expect(nextTarget([at(0, 2), at(0, 9), ...row], density)).toBe(3);
  });

  it('counts only the living, and takes the nearest on a tie', () => {
    const group = [at(0, 2), at(1, 2), at(9, 10), at(10, 10, { isAlive: false }), at(11, 10)];
    expect(nextTarget(group, density)).toBe(0);
  });
});
