import { describe, expect, it } from 'vitest';

import { add, mod } from '@/testing/build';
import { attackOf, simulateBuild } from '@/testing/metrics';

import { statusHits } from './statusHits';

/** A melee weapon whose combo lasts 5 s. */
const MELEE = { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' };

const relentless = (change: object = {}) =>
  mod('relentless-combination', [add('combo.onStatus.bleed', 1, { op: 'ADD' })], change);

/** One Slash hit at the start, which procs Bleed once: 6 ticks, 1 s apart. */
const SLASH = attackOf('normal', { damage: { slash: 100 }, statusChance: 1, fireRate: 0.1 });

const stepsOf = (
  modules: readonly { readonly id: string }[],
  build: object = {},
  attack: object = SLASH,
) =>
  simulateBuild({
    attacks: [attack],
    weaponChange: { melee: MELEE },
    modules,
    build,
    scenario: { duration: 8 },
  }).timeline.combo?.map(({ t, value }) => [t, value]);

const RULES = { count: 0, initial: 0, duration: 5, chance: 0, efficiency: 0, most: 12 };
const EXPECTED = { count: (share: number) => share, pick: () => new Map() };

describe('Relentless Combination (its page, ABA-506)', () => {
  it('adds a hit for each Slash proc and each Bleed tick, at its chance', () => {
    const rules = { ...RULES, onStatus: new Map([['bleed', 0.5]]) };
    expect(statusHits(rules, [{ status: 'bleed', count: 2 }], EXPECTED)).toBe(1);
    expect(statusHits(rules, [{ status: 'ignite', count: 1 }], EXPECTED)).toBe(0);
    expect(statusHits(RULES, [{ status: 'bleed', count: 1 }], EXPECTED)).toBe(0);
  });

  it('gives each of those hits the combo count chance too, as True Punishment’s', () => {
    const rules = { ...RULES, chance: 0.5, onStatus: new Map([['bleed', 1]]) };
    expect(statusHits(rules, [{ status: 'bleed', count: 1 }], EXPECTED)).toBe(1.5);
  });

  it('a Slash hit is 2 combo hits and each of its 6 Bleed ticks 1 more, each starting the timer again', () => {
    expect(stepsOf([])).toEqual([
      [0, 1],
      [5, 0],
    ]);
    expect(stepsOf([relentless()])).toEqual([
      [0, 2],
      [1, 3],
      [2, 4],
      [3, 5],
      [4, 6],
      [5, 7],
      [6, 8],
    ]);
  });

  it('adds a quarter of a hit at rank 0 of 3', () => {
    const build = { modules: [{ moduleId: 'relentless-combination', rank: 0 }] };
    const steps = stepsOf([relentless({ rank: { max: 3, perRank: 'linear' } })], build);
    expect(steps?.[0]).toEqual([0, 1.25]);
    expect(steps?.[6]).toEqual([6, 2.75]);
  });

  it('adds none for an attack with no Slash', () => {
    const impact = attackOf('normal', { damage: { impact: 100 }, statusChance: 1, fireRate: 0.1 });
    expect(stepsOf([relentless()], {}, impact)).toEqual([
      [0, 1],
      [5, 0],
    ]);
  });
});
