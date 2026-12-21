import { must } from '@abacus/data/assert';
import type { StanceHit } from '@abacus/data/schema/stance';
import { describe, expect, it } from 'vitest';

import type { Assumptions } from '@/assumptions';
import { swungTogether } from '@/build/stanceHit';
import { add, mod } from '@/testing/build';
import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';

const MELEE = { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' };
const SWING = attackOf('normal', { fireRate: 1, ammoCost: 0, statusChance: 0, critChance: 0 });
const OVERLOAD = mod('overload', [
  add('damage.conditionOverload', { value: 0.8, times: ['statusType'] }),
]);
const PRESSURE_POINT = mod('pressure-point', [add('damage.base', 1.2)]);

/** The test stance's neutral combo, a 300% swing, then one of 2 × 200% and 100%, on one status type. */
const SETUP = {
  attacks: [SWING],
  weaponChange: { melee: MELEE },
  build: { stance: { id: 'test-stance', combo: 'neutral' } },
  scenario: {
    enemy: {
      ...{ id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] },
      statuses: { corrosion: 1 },
    },
  },
};

type Change = {
  readonly modules?: readonly { readonly id: string }[];
  readonly assumptions?: Partial<Assumptions>;
};

const hitsOf = ({ modules = [OVERLOAD, PRESSURE_POINT], assumptions = {} }: Change = {}) =>
  must(measureBuild({ ...SETUP, modules, assumptions }).stance, 'The combo').swings.map(
    ({ hits }) => hits.map(({ trace }) => must(trace[0], 'A hit')),
  );

/** What a hit's base and stance make of 100 damage: the mods' and Condition Overload's bonuses in it. */
const sizeOf = ({ factors }: ReturnType<typeof hitsOf>[number][number]) =>
  factors
    .filter(({ name }) => name === 'base' || name === 'stance')
    .reduce((product, { value }) => product * value, 1);

/** Whether a hit's stance multiplier names an effect that takes from it. */
const isSpared = ({ factors }: Parameters<typeof sizeOf>[0]) =>
  factors.some(({ name, effects }) => name === 'stance' && effects.length > 0);

const sizes = (change?: Change) => hitsOf(change).map((swing) => swing.map(sizeOf));

describe('Condition Overload on a stance’s swings (T-104, ABA-649)', () => {
  it('takes the multiplier on a swing of one hit, and none of it beside other hits', () => {
    const [[alone], [twice, once]] = sizes() as [[number], [number, number]];
    expect(alone).toBeCloseTo(100 * 3 * (2.2 + 0.8), 9);
    expect(twice).toBeCloseTo(100 * (2 * 2.2 + 0.8), 9);
    expect(once).toBeCloseTo(100 * (2.2 + 0.8), 9);
  });

  it('takes it on both if overloadSkipsStance is off', () => {
    const [, second] = sizes({ assumptions: { overloadSkipsStance: false } });
    expect(second?.[0]).toBeCloseTo(100 * 2 * (2.2 + 0.8), 9);
  });

  it('leaves the multiplier whole without it: 200%', () => {
    const [, second] = hitsOf({ modules: [PRESSURE_POINT] });
    const stance = second?.[0]?.factors.find(({ name }) => name === 'stance');
    expect(stance).toEqual({ name: 'stance', value: 2, effects: [] });
  });

  it('names Condition Overload behind the multiplier it takes from, and seeds the ticks the same', () => {
    const hit = must(hitsOf()[1]?.[0], 'The 200% hit');
    const stance = hit.factors.find(({ name }) => name === 'stance');
    expect(stance?.effects.map(({ source }) => source.id)).toEqual(['overload']);
    // A Bleed ticks for 35% of its seed, and the one +1 a stack has.
    expect(hit.dots[0]?.damage).toBeCloseTo(0.35 * (100 * (2 * 2.2 + 0.8) + 1), 3);
  });

  it('holds in a fight, whose swings are the same hits', () => {
    const { trace } = simulateBuild({ ...SETUP, modules: [OVERLOAD, PRESSURE_POINT] });
    // The enemy's Corrosive and nothing else yet.
    expect(sizeOf(must(trace.find(isSpared), 'A 200% hit'))).toBeCloseTo(100 * (2 * 2.2 + 0.8), 9);
  });
});

describe('the hits of a swing that come beside others', () => {
  const marksOf = (...hits: readonly StanceHit[]) =>
    swungTogether(hits).map(({ besideOthers }) => besideOthers === true);

  it('are those of a swing with two or more listed, not one that lands twice', () => {
    expect(marksOf({ multiplier: 2, count: 2 })).toEqual([false]);
    expect(marksOf({ multiplier: 1, count: 2 }, { multiplier: 2, count: 1 })).toEqual([true, true]);
  });

  it('are neither a slam nor a wave, nor a hit with one of those alone', () => {
    const slam = { multiplier: 1, count: 1, kind: 'slam' } as const;
    const wave = { multiplier: 1, count: 1, kind: 'ranged' } as const;
    const five = { multiplier: 5, count: 1 };
    expect(marksOf(five, slam)).toEqual([false, false]);
    expect(marksOf(five, wave)).toEqual([false, false]);
    expect(marksOf(five, { multiplier: 1, count: 1 }, slam)).toEqual([true, true, false]);
  });
});
