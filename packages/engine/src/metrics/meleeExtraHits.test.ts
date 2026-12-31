import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import { enemy } from '@abacus/data/testing/fixtures';

import { add, mod } from '@/testing/build';
import { attackOf, measureBuild, simulateBuild } from '@/testing/metrics';
import type { HitTrace } from '@/trace/hitTrace';

/** The test rifle as a sword: the same numbers, in the melee slot. */
const SWORD = { slot: 'melee', class: ['sword'] };

/** 100 Impact a hit, that crits as likely as this for 2x, with no procs of its own. */
const swing = (critChance: number) =>
  attackOf('normal', {
    damage: { impact: 100 },
    critChance,
    critMultiplier: 2,
    statusChance: 0,
    flags: ['canCrit'],
  });

const spawnOf = (id: string, change: object) => ({
  id,
  pct: 1,
  procRule: 'statusChance',
  critRule: 'never',
  factionRule: 'again',
  ...change,
});

/** Melee Duplicate as the library has it: 25% to 100% of crits make a copy of the hit. */
const DUPLICATE = mod('duplicate', [], {
  kind: 'arcane',
  rank: { max: 5, perRank: [0.25, 0.4, 0.55, 0.7, 0.85, 1] },
  compat: { slots: ['melee'] },
  spawns: [
    spawnOf('duplicate', {
      damageType: 'weapon',
      onCrit: 1,
      critRule: 'independent',
      factionRule: 'once',
    }),
  ],
});

/** Toxic Lash at its most: 30% of each hit as Toxin, sure to proc, doubled on melee. */
const LASH = mod('lash', [], {
  compat: { slots: ['primary', 'melee'] },
  spawns: [
    spawnOf('lash', { pct: 0.3, damageType: 'toxin', doubledFor: ['melee'], procRule: 'always' }),
  ],
});

/** Xata's Whisper at its most: 26% of each hit as Void. */
const XATA = mod('xata', [], {
  compat: { slots: ['primary', 'melee'] },
  spawns: [spawnOf('xata', { pct: 0.26, damageType: 'void' })],
});

type Setup = {
  readonly modules: readonly { readonly id: string }[];
  readonly critChance?: number;
  readonly rank?: number;
  readonly weapon?: object;
  readonly change?: object;
};

const measureOf = ({ modules, critChance = 0.5, rank, weapon = SWORD, change = {} }: Setup) =>
  measureBuild({
    modules,
    attacks: [swing(critChance)],
    weaponChange: weapon,
    build: {
      modules: modules.map(({ id }) => ({ moduleId: id, ...(rank === undefined ? {} : { rank }) })),
    },
    ...change,
  });

/** The headline shot's hit on the body, and the extra hits it makes. */
const hitOf = (setup: Setup) => {
  const [first] = must(measureOf(setup).byAttack[0], 'The attack').shots;
  return must(first?.shot.hits[0], 'The hit');
};

describe('Melee Duplicate (the wiki’s Melee Duplicate and Extra Hit pages, ABA-34)', () => {
  it('makes a copy as likely as the hit crits, times its chance at its rank', () => {
    expect(hitOf({ modules: [DUPLICATE] }).extras.map(({ count }) => count)).toEqual([0.5]);
    expect(hitOf({ modules: [DUPLICATE], rank: 0 }).extras[0]?.count).toBeCloseTo(0.125, 12);
    expect(hitOf({ modules: [DUPLICATE], critChance: 0 }).extras[0]?.count).toBe(0);
  });

  it('copies yellow crits only: an orange crit makes none (the wiki, T-67)', () => {
    const countAt = (critChance: number) => hitOf({ modules: [DUPLICATE], critChance }).extras[0];
    expect(countAt(1)?.count).toBe(1);
    expect(countAt(1.5)?.count).toBeCloseTo(0.5, 12);
    expect(countAt(2)?.count).toBe(0);
  });

  it('copies the hit whole, with faction once and its own crit', () => {
    const bane = mod('bane', [add('damage.faction.grineer', 0.3)], {
      compat: { slots: ['melee'] },
    });
    const target = { ...enemy, id: 'target', baseHealth: 1000 };
    const change = {
      enemies: [target],
      scenario: { enemy: { id: 'target', level: 1, steelPath: false, modifiers: [] } },
    };
    const { hit, extras } = hitOf({ modules: [bane, DUPLICATE], change });
    const [copy] = extras;
    expect(copy?.hit.trace.extraOf?.id).toBe('duplicate');
    expect(copy?.hit.trace.extraBase).toBeUndefined();
    expect(copy?.hit.total).toBeCloseTo(hit.total, 12);
    expect(copy?.hit.trace.factors.map(({ name }) => name)).toEqual(
      hit.trace.factors.map(({ name }) => name),
    );
  });

  it('adds its share of a hit to the shot', () => {
    const plain = measureOf({ modules: [] }).perShot;
    expect(measureOf({ modules: [DUPLICATE] }).perShot).toBeCloseTo(plain * 1.5, 9);
  });

  it('makes another of Toxic Lash’s extra hits instead, with Toxic Lash on (Bugs)', () => {
    const { extras } = hitOf({ modules: [LASH, DUPLICATE] });
    expect(
      extras.map(({ hit, count }) => [hit.trace.extraOf?.id, [...hit.perType.keys()], count]),
    ).toEqual([
      ['lash', ['toxin'], 1],
      ['duplicate', ['toxin'], 0.5],
    ]);
    expect(extras[1]?.hit.total).toBeCloseTo(extras[0]?.hit.total ?? 0, 12);
  });

  it('makes another of the first of Xata’s Whisper and Toxic Lash only', () => {
    const { extras } = hitOf({ modules: [XATA, LASH, DUPLICATE] });
    expect(extras.map(({ hit }) => [...hit.perType.keys()])).toEqual([
      ['void'],
      ['toxin'],
      ['void'],
    ]);
  });
});

describe('Toxic Lash on a gun and on a melee weapon (the wiki’s Toxic Lash page, ABA-34)', () => {
  const shareOf = (weapon: object) => {
    const { hit, extras } = hitOf({ modules: [LASH], critChance: 0, weapon });
    return (extras[0]?.hit.total ?? 0) / hit.total;
  };

  it('is 30% of each hit on a gun, and doubled to 60% on melee', () => {
    expect(shareOf({})).toBeCloseTo(0.3, 12);
    expect(shareOf(SWORD)).toBeCloseTo(0.6, 12);
  });
});

describe('an extra hit at a combo (the wiki’s Extra Hit page, ABA-662)', () => {
  const COMBO = 80;
  const COUNTED = {
    ...SWORD,
    melee: { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' },
  };
  const comboOf = ({ trace }: { readonly trace: HitTrace }) =>
    trace.factors.find(({ name }) => name === 'combo')?.value;

  const heavyAt = (combo: number, spawner: { readonly id: string }) =>
    hitOf({
      modules: [spawner],
      weapon: COUNTED,
      change: {
        attacks: [{ ...swing(1), flags: ['canCrit', 'heavy'] }],
        build: { combo, modules: [{ moduleId: spawner.id }] },
      },
    });

  it('is its share of a heavy at 5x, not × the combo again', () => {
    const { hit, extras } = heavyAt(COMBO, XATA);
    expect(comboOf(hit)).toBe(5);
    expect((extras[0]?.hit.total ?? 0) / hit.total).toBeCloseTo(0.26, 12);
  });

  it('is the heavy again where it is a copy, combo and all', () => {
    const { hit, extras } = heavyAt(COMBO, DUPLICATE);
    expect(extras[0]?.hit.total).toBeCloseTo(hit.total, 9);
  });

  it('is its share of a sniper rifle’s shot at 2.5x', () => {
    const { hit, extras } = hitOf({
      modules: [XATA],
      critChance: 0,
      weapon: { sniperCombo: { minHits: 1, reset: 2 } },
      change: { build: { aiming: true, sniperCombo: 15, modules: [{ moduleId: 'xata' }] } },
    });
    expect(hit.trace.factors.find(({ name }) => name === 'sniperCombo')?.value).toBe(2.5);
    expect((extras[0]?.hit.total ?? 0) / hit.total).toBeCloseTo(0.26, 12);
  });
});

describe('Melee Duplicate in a fight (ABA-34)', () => {
  const fightOf = (mode: 'expected' | 'montecarlo', duration: number) =>
    simulateBuild({
      modules: [DUPLICATE],
      attacks: [swing(0.5)],
      weaponChange: SWORD,
      scenario: { duration, mode, runs: 1 },
    });

  it('deals in expected value what the closed form does, shot by shot', () => {
    const perShot = measureOf({ modules: [DUPLICATE] }).perShot;
    expect(fightOf('expected', 1).direct).toBeCloseTo(8 * perShot, 6);
  });

  it('makes no copy of an orange crit (the wiki, T-67)', () => {
    const { trace } = simulateBuild({
      modules: [DUPLICATE],
      attacks: [swing(2)],
      weaponChange: SWORD,
      scenario: { duration: 5, mode: 'montecarlo', runs: 1 },
    });
    expect(trace.length).toBeGreaterThan(0);
    expect(trace.some(({ extraOf }) => extraOf !== undefined)).toBe(false);
  });

  it('copies only crits, and rolls its own: a copy can be white', () => {
    const { trace } = fightOf('montecarlo', 5);
    const totals = (extra: boolean) =>
      trace.filter(({ extraOf }) => (extraOf !== undefined) === extra);
    const parentOf = (t: number) =>
      must(
        totals(false).find((each) => each.t === t),
        'Its hit',
      );
    const sum = (perType: ReadonlyMap<string, number>) =>
      [...perType.values()].reduce((total, value) => total + value, 0);
    const copies = totals(true).map(({ t, perType }) => [sum(parentOf(t).perType), sum(perType)]);
    expect(copies.length).toBeGreaterThan(0);
    expect(copies.every(([parent]) => (parent ?? 0) > 150)).toBe(true);
    expect(copies.some(([, copy]) => (copy ?? 0) < 150)).toBe(true);
  });
});
