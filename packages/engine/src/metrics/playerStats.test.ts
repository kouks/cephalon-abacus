import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { attackOf, measureBuild } from '@/testing/metrics';

/** Primary Bulwark: +1% damage an armor past 1,000, up to +500% (its wiki page). */
const BULWARK = mod('primary-bulwark', [
  add('damage.base', { value: 0.01, times: ['armor'], over: 1000, max: 5 }),
]);

/** Melee Retaliation: 30% a whole 200 shields and 15% a whole 200 overshields (its wiki page). */
const RETALIATION = mod('melee-retaliation', [
  add('damage.base', { value: 0.3, times: ['shields'], per: 200, max: 4.2 }),
  add('damage.base', { value: 0.15, times: ['overshields'], per: 200, max: 4.2 }),
]);

/** Primary Overcharge: at 90% energy, multishot of 35% of max energy, up to 350% (its wiki page). */
const OVERCHARGE = mod('primary-overcharge', [
  {
    ...add('multishot', { value: 0.0035, times: ['maxEnergy'], max: 3.5 }),
    condition: { trigger: 'whileEnergyAt90', target: 'self' },
  },
]);

/** The test rifle without procs, so only the arcanes change its hits. */
const PLAIN = attackOf('normal', { statusChance: 0 });

type Setup = {
  readonly player?: object;
  readonly modules: readonly { readonly id: string }[];
  readonly switches?: 'on' | 'off';
};

const measured = ({ player, modules, switches = 'on' }: Setup) =>
  measureBuild({
    attacks: [PLAIN],
    modules,
    build: {
      conditionals: { all: switches, overrides: [] },
      ...(player === undefined ? {} : { player }),
    },
  });

/** What the modules multiply a shot by for this player, against none. */
const gainOf = (setup: Setup) =>
  measured(setup).perShot / measured({ ...setup, modules: [] }).perShot;

describe('Primary Bulwark (the wiki’s page, ABA-311)', () => {
  it.each([
    [800, 1],
    [1000, 1],
    [1200, 3],
    [1500, 6],
    [2400, 6],
  ])('at %i armor deals x%d', (armor, gain) => {
    expect(gainOf({ player: { armor }, modules: [BULWARK] })).toBeCloseTo(gain, 12);
  });

  it('gives nothing to a build with no player', () => {
    expect(gainOf({ modules: [BULWARK] })).toBe(1);
  });
});

describe('Melee Retaliation (the wiki’s page, ABA-311)', () => {
  it('melee retaliation at 700 shields and 300 overshields is 105%', () => {
    const player = { shields: 700, overshields: 300 };
    expect(gainOf({ player, modules: [RETALIATION] })).toBeCloseTo(2.05, 12);
  });

  it('counts whole 200s alone, and stops at 420%', () => {
    expect(gainOf({ player: { shields: 399 }, modules: [RETALIATION] })).toBeCloseTo(1.3, 12);
    expect(gainOf({ player: { shields: 3000 }, modules: [RETALIATION] })).toBeCloseTo(5.2, 12);
  });
});

describe('Primary Overcharge (the wiki’s page, ABA-311)', () => {
  it('adds 35% of max energy as multishot while its switch is on', () => {
    const player = { maxEnergy: 300 };
    expect(gainOf({ player, modules: [OVERCHARGE] })).toBeCloseTo(2.05, 12);
    expect(gainOf({ player, modules: [OVERCHARGE], switches: 'off' })).toBe(1);
  });

  it('stops at 350%, at 1,000 max energy', () => {
    expect(gainOf({ player: { maxEnergy: 1200 }, modules: [OVERCHARGE] })).toBeCloseTo(4.5, 12);
  });
});
