import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import type { GoldenFixture, Observed } from '@abacus/data/schema/goldenFixture';

import { moduleSchema } from '@abacus/data/schema/module';

import { compare } from './compare';
import { describeMismatch, isMatch } from './comparison';
import { loadFixtures } from './loadFixtures';
import { runOf } from './runOf';

const fixtureOf = (id: string): GoldenFixture =>
  must(
    loadFixtures().find(({ fixture }) => fixture.id === id),
    `No fixture ${id}`,
  ).fixture;

/** A fixture's first case, as if something else had been seen. */
const mismatchesOf = (id: string, observed: Observed, caseIndex = 0) => {
  const fixture = fixtureOf(id);
  const { scenario } = must(fixture.cases[caseIndex], 'No such case');
  return compare(observed, runOf(fixture, scenario), fixture.tolerance)
    .filter((comparison) => !isMatch(comparison))
    .map(describeMismatch);
};

describe('a mismatch', () => {
  it('is none when all agrees', () => {
    expect(mismatchesOf('T-1', { hits: { white: 29, yellow: 46 } })).toEqual([]);
  });

  it('of a hit comes with its factors', () => {
    const [line = ''] = mismatchesOf('T-1', { hits: { white: 28, yellow: 46 } });
    expect(line.split('\n')[0]).toMatch(/^white hit: reported 28, computed 28\.875/);
    expect(line).toMatch(/^vulnerability +slash +1\.5 +1\.39394$/m);
  });

  it('can be of what the shot sets off', () => {
    const fixture = fixtureOf('T-1');
    const { scenario } = must(fixture.cases[0], 'No case');
    const build = { ...scenario.build, weaponId: 'penta' };
    const aim = { head: 0, body: 1, missBy: 3 };
    const run = runOf(fixture, { ...scenario, build, aim });
    const computed = (seen: Observed) => compare(seen, run, {}).map((entry) => entry.computed);
    const hits = { white: 175 };
    expect(computed({ hits, hitsOf: 'grenade-detonation' })).toEqual([175]);
    expect(computed({ hits })).toEqual([0]);
    expect(() => computed({ hits, hitsOf: 'cluster' })).toThrow('The shot sets off no "cluster"');
  });

  it('can be a colour that never shows', () => {
    const [line = ''] = mismatchesOf('T-1', { hits: { orange: 64 } });
    expect(line).toBe(
      'orange hit: reported 64, computed nothing\nNo orange hit can happen at this crit chance',
    );
  });

  it('can be red! and beyond, tiers 4 to 6 (BIBLE §7)', () => {
    const fixture = fixtureOf('T-1');
    const { scenario } = must(fixture.cases[0], 'No case');
    const crits = moduleSchema.parse({
      id: 'crits',
      name: 'Crits',
      source: 'https://wiki.warframe.com/w/Critical_Hit',
      gameVersion: '44.1.4.1',
      kind: 'mod',
      rank: { max: 0, perRank: 'linear' },
      compat: { slots: ['primary'] },
      effects: [{ bucket: 'crit.chanceFlat', op: 'ADD', value: 3.5 }],
    });
    const build = { ...scenario.build, modules: [{ moduleId: 'crits' }] };
    const run = runOf({ ...fixture, modules: [crits] }, { ...scenario, build });
    const seen = { hits: { red: 1, 'red!': 1, 'red!!': 1 } };
    const [red, bang, bangs] = compare(seen, run, {}).map(({ computed }) => computed);
    expect(red).toBeGreaterThan(0);
    expect(bang).toBeGreaterThan(red ?? 0);
    expect(bangs).toBeUndefined();
  });

  it('can be in the arsenal', () => {
    const seen = {
      arsenalDamage: { blast: 39.6, viral: 41.8 },
      arsenal: { multishot: 2, none: 1 },
    };
    expect(mismatchesOf('T-3', seen)).toEqual([
      'arsenal viral: reported 41.8, computed nothing',
      'arsenal multishot: reported 2, computed 1',
      'arsenal none: reported 1, computed nothing',
    ]);
  });

  it('can be in the arsenal’s total, which counts multishot', () => {
    expect(mismatchesOf('T-22', { arsenalTotal: 341.7 })).toEqual([]);
    expect(mismatchesOf('T-22', { arsenalTotal: 168.8 })).toEqual([
      expect.stringMatching(/^arsenal total: reported 168\.8, computed 341\.71875$/),
    ]);
  });

  it('can be in the time it takes', () => {
    const seen = { firing: [{ shots: 30, seconds: 3.8 } as const] };
    expect(mismatchesOf('T-17', seen)).toEqual([
      expect.stringMatching(/^seconds for 30 shots: reported 3\.8, computed 3\.22/),
    ]);
    const magazine = { firing: [{ shots: 'magazine', seconds: 7.7 } as const] };
    expect(mismatchesOf('T-18', magazine)).toEqual([
      expect.stringMatching(/^seconds for a magazine: reported 7\.7, computed 15\.4/),
    ]);
  });

  it('can be a proc that should not happen', () => {
    expect(mismatchesOf('T-14', { neverProcs: ['slash', 'impact'] })).toEqual([
      expect.stringMatching(/^impact proc weight: reported 0, computed 0\.\d+$/),
    ]);
  });

  it('can be in what wore an enemy down', () => {
    const seen = { depleted: [{ layer: 'health', hits: { white: 5 }, last: 'white' } as const] };
    const [line = ''] = mismatchesOf('T-36', seen);
    expect(line).toMatch(/^health: reported more than 2400 and at most 3000, computed 8717\.8/);
    expect(line).toMatch(/^health base 100$/m);
  });

  it('can be in what one hit showed on each layer', () => {
    const seen = { layered: [{ colour: 'white', shown: { health: 1 } } as const] };
    const [line = ''] = mismatchesOf('T-36', seen);
    expect(line).toMatch(/^white hit, shown on health: reported 1, computed 600$/m);
    expect(line).toMatch(/^health: shows 600, loses 600$/m);
  });

  it('can be in a shot’s projectiles, the multishot rounded either way', () => {
    expect(mismatchesOf('T-95', { projectiles: [1, 2, 3] })).toEqual([
      'projectiles of shot 3: reported 3, computed 2\nA shot fires 1 or 2 at 1.9 multishot',
    ]);
  });

  it('needs to be about one part', () => {
    const fixture = fixtureOf('T-1');
    const { scenario } = must(fixture.cases[0], 'No case');
    const both = { ...scenario, aim: { head: 0.5, body: 0.5 } };
    const run = runOf(fixture, both);
    const seen = { hits: { white: 29 } };
    expect(() => compare(seen, run, {})).toThrow('A fixture aims at one part');
  });
});

describe('a tolerance', () => {
  const comparison = { what: 'hit', observed: 29, tolerance: 0.5 };

  it.each([
    [28.5, true],
    [29.5, true],
    [28.49, false],
    [29.51, false],
    [undefined, false],
  ])('of 0.5 around 29, for %d: %s', (computed, expected) => {
    expect(isMatch({ ...comparison, computed })).toBe(expected);
  });
});
