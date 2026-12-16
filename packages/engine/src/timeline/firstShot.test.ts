import { describe, expect, it } from 'vitest';

import type { Conditional } from '@/build/types';

import type { Cycle } from './cycle';
import { isFirstInMagazine, isLastInMagazine, withShotIn } from './firstShot';

const cycleOf = (rounds: number, magazine: number): Cycle => ({
  charge: 0,
  burst: { count: 1, delay: 0 },
  delay: 0.5,
  magazine,
  rounds,
  reload: 2,
  hidesDelay: false,
});

/** Which of a magazine's shots, from the 1st, are its first (Primed Chamber's page). */
const firstOf = (cycle: Cycle, shots: number) =>
  Array.from({ length: shots }, (_, shot) => shot + 1).filter((shot) =>
    isFirstInMagazine(cycle, { left: 0, fired: 0, shots: shot - 1 }),
  );

describe('a magazine’s first shot (Primed Chamber’s page, ABA-504)', () => {
  it('is the first shot alone without ammo efficiency', () => {
    expect(firstOf(cycleOf(6, 6), 6)).toEqual([1]);
  });

  it('is each shot while the counter reads one less than its most: the 4th to 7th at a quarter round', () => {
    expect(firstOf(cycleOf(6, 24), 24)).toEqual([4, 5, 6, 7]);
  });

  it('keeps to whole rounds where a share of one sums to a round', () => {
    expect(firstOf(cycleOf(6, 6 / (1 - 0.6)), 15)).toEqual([3, 4]);
  });

  it('is never a shot that spends nothing, and every shot of a magazine of one (the Vectis)', () => {
    expect(firstOf(cycleOf(6, Number.POSITIVE_INFINITY), 10)).toEqual([]);
    expect(firstOf(cycleOf(1, 1), 3)).toEqual([1, 2, 3]);
  });
});

/** Which of a magazine's shots, from the 1st, are its last (Synth Charge's page). */
const lastOf = (cycle: Cycle, shots: number) =>
  Array.from({ length: shots }, (_, shot) => shot + 1).filter((shot) =>
    isLastInMagazine(cycle, { left: 0, fired: 0, shots: shot - 1 }),
  );

describe('a magazine’s last shot (Synth Charge’s page, ABA-513)', () => {
  it('is the shot that empties it, with ammo efficiency too, and none past it', () => {
    expect(lastOf(cycleOf(6, 6), 8)).toEqual([6]);
    expect(lastOf(cycleOf(6, 24), 24)).toEqual([24]);
  });

  it('is the share of one a magazine ends on, and never a shot that spends nothing', () => {
    expect(lastOf(cycleOf(6, 7.5), 8)).toEqual([8]);
    expect(lastOf(cycleOf(6, Number.POSITIVE_INFINITY), 10)).toEqual([]);
  });
});

describe('the stacks a fight sets shot by shot', () => {
  const switchOf = (key: string, trigger: Conditional['trigger'], maxStacks: number) => ({
    key,
    source: { id: key, name: key },
    trigger,
    state: 'on' as const,
    maxStacks,
    stacks: maxStacks,
  });
  const chamber = switchOf('chamber', 'whileFirstInMagazine', 1);
  const charge = switchOf('charge', 'whileLastInMagazine', 1);
  const other = switchOf('other', 'onKill', 5);
  const stacks = new Map([
    ['chamber', 1],
    ['other', 3],
  ]);
  const all = [chamber, charge, other];

  it('put a first or last shot’s at its most, any other shot’s at none, and leave the rest', () => {
    expect([...withShotIn(stacks, all, { first: true, last: false })]).toEqual([
      ['chamber', 1],
      ['other', 3],
      ['charge', 0],
    ]);
    expect([...withShotIn(stacks, all, { first: false, last: true })]).toEqual([
      ['chamber', 0],
      ['other', 3],
      ['charge', 1],
    ]);
  });
});
