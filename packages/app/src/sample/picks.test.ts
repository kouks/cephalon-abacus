import { describe, expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';

import { simulateNow } from '@/engine/evaluateNow';
import { GUN_WORDS } from '@/format/attackWords';
import type { Range } from '@/graphs/time';
import { library } from '@/testing/library';
import { scenarioOf } from '@/testing/scenario';

import { type Picked, picksOf } from './picks';

/** Soma Prime for 20 s, whose bars of 0.2 s hold three of its 15 shots a second, or fewer. */
const fight = simulateNow(
  { ...scenarioOf({ weaponId: 'soma-prime' }), duration: 20, mode: 'montecarlo', runs: 1, run: 0 },
  library,
);

/** A graph's picks, kept as the section keeps them: each press is read again after it. */
const picking = (window?: Range) => {
  let picked: Picked | undefined;
  const onPick = vi.fn((next: Picked | undefined) => (picked = next));
  const read = () => picksOf({ fight, library, words: GUN_WORDS, window, picked, onPick })('g');
  const panel = () => must(read().panel, 'A shot is open');
  return { read, panel, next: () => panel().next.onPress?.() };
};

describe('a shot opened from its bar (ABA-193, ABA-308)', () => {
  it('says its place in a bar of three shots, and steps through each, then to the next bar', () => {
    const { read, panel, next } = picking();
    read().onSelect('bar-20');
    const seen = [0, 1, 2, 3].map(() => {
      const { title, place } = panel();
      const { selected } = read();
      next();
      return [selected, title, place];
    });
    expect(seen).toEqual([
      ['bar-20', 'Shot 31', '1 of 3 in this bar'],
      ['bar-20', 'Shot 32', '2 of 3 in this bar'],
      ['bar-20', 'Shot 33', '3 of 3 in this bar'],
      ['bar-22', 'Shot 34', '1 of 3 in this bar'],
    ]);
  });

  it('says no place of a bar’s only shot, or of a shot past the window', () => {
    // The gun's second shot comes at 0.12 s, its third after the window.
    const { read, panel, next } = picking({ from: 0, until: 0.15 });
    read().onSelect('bar-1');
    expect(read().selected).toBe('bar-1');
    expect(panel()).toMatchObject({ title: 'Shot 2' });
    expect(panel()).not.toHaveProperty('place');
    next();
    expect(read().selected).toBeUndefined();
    expect(panel()).toMatchObject({ title: 'Shot 3' });
    expect(panel()).not.toHaveProperty('place');
  });
});
