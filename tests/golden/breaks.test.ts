import { expect, it } from 'vitest';

import type { Observed } from '@abacus/data/schema/goldenFixture';

import { compareBreaks } from './breaks';
import { describeMismatch, isMatch } from './comparison';
import { runOn } from './made';

/**
 * 2,400 shields at most that just broke, with three Magnetic stacks: a hit of 60, then the test
 * rifle's Electricity proc of that seed, (60 + 1) × 0.5 = 30.5, × 2.5 on the shields at first.
 */
const BROKEN = { shield: 2400, statuses: { disrupt: 3 }, broken: ['shield'] } as const;

const compared = (observed: Observed, layers: Parameters<typeof runOn>[0] = BROKEN) => {
  const attack = runOn(layers).result.byAttack[0];
  if (attack === undefined) throw new Error('The test rifle has a firing mode');
  return compareBreaks(observed, attack, 0.5);
};

const SEEN = {
  breaks: [{ layer: 'shield', hit: 60, first: { shield: 72, health: 2 }, tick: 31, ticks: 6 }],
} as const;

it('a break shows its hit, its proc’s first tick in the gate’s window, then the rest in full', () => {
  expect(compared(SEEN).map(isMatch)).toEqual([true, true, true, true, true]);
});

it('a mismatch lists what made the number, and what each layer showed and lost', () => {
  const observed = { breaks: [{ layer: 'shield', first: { shield: 75 } }] } as const;
  const [line] = compared(observed).map(describeMismatch);
  expect(line?.split('\n').slice(0, 2)).toEqual([
    "shield break, its proc's first tick shown on shield: reported 75, computed 72",
    'seed: 61',
  ]);
  expect(line).toContain('gate electricity: 0.05');
  expect(line).toContain('shield: shows 72, loses 0');
});

it('a case where nothing broke has no break, and says so', () => {
  const [entry] = compared({ breaks: [{ layer: 'shield', hit: 60 }] }, { shield: 2400 });
  expect(entry?.computed).toBeUndefined();
  expect(entry?.explain?.()).toBe('Nothing broke that gives a hit');
});
