import { expect, it } from 'vitest';

import { library } from '@/testing/library';

import { critSharesOf, killedWords, sourceSharesOf } from './runsSummary';

const spread = (killed: number) => ({
  runs: 200,
  seed: 1,
  killed,
  dps: { mean: 1, p10: 1, median: 1, p90: 1 },
  timeToKill: {},
  each: [],
  picks: { fastest: 0, median: 0, slowest: 0 },
});

const fight = { lasted: 60, direct: 1, dot: 0 };

it('says how many runs killed, and how many lived through the fight', () => {
  expect(killedWords({ ...fight, spread: spread(1) }, 60)).toBe('100% killed');
  expect(killedWords({ ...fight, spread: spread(0.98) }, 60)).toBe(
    '98% killed · 2% lived through 60 s',
  );
  expect(killedWords({ ...fight, spread: spread(0) }, 60)).toBe('Every run lived through 60 s');
  expect(killedWords({ ...fight, timeToKill: 8.42 }, 60)).toBe('Killed in 8.42 s');
  expect(killedWords(fight, 60)).toBe('Lived through 60 s');
});

it('names each crit tier by its colour, the deeper reds numbered', () => {
  const crits = [0, 1, 2, 3, 4].map((tier) => ({ tier, share: 0.2 }));
  const names = critSharesOf({ sources: [], crits, uptime: [] }).map(({ label }) => label);
  expect(names).toEqual(['White', 'Yellow', 'Orange', 'Red', 'Red 2']);
});

it('names a source by what dealt it: the hits, a module, or a status’s ticks', () => {
  const sources = [
    { kind: 'direct', share: 0.5 },
    { kind: 'extra', source: { id: 'toxic-lash', name: 'Toxic Lash' }, share: 0.2 },
    { kind: 'ticks', status: 'poison', share: 0.2 },
    { kind: 'ticks', status: 'detonate', share: 0.1 },
  ] as const;
  const shares = sourceSharesOf({ sources, crits: [], uptime: [] }, library);
  expect(shares.map(({ label }) => label)).toEqual([
    'Direct hits',
    'Toxic Lash',
    'Poison ticks',
    'Detonate',
  ]);
  expect(shares.map(({ isHatched }) => isHatched)).toEqual([false, false, true, true]);
});
