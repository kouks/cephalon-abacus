import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import { weapon } from '@abacus/data/testing/fixtures';

import { add, makeLibrary, makeScenario, mod } from '@/testing/build';

import { buildAttack } from './buildAttack';
import { comboMultiplier, keptCount } from './combo';
import { makeLoadout } from './loadout';

/** Gram Prime's melee numbers: a combo lasts 5 s. */
const MELEE = {
  range: 2.9,
  comboDuration: 5,
  followThrough: 0.6,
  stanceClass: 'heavy-blade',
};

type Setup = {
  readonly modules?: readonly { readonly id: string }[];
  readonly combo?: number;
  readonly melee?: object | false;
};

/** The test rifle, 20% crit and 20% status, with a melee weapon's numbers unless `melee` is false. */
const loadoutOf = ({ modules = [], combo, melee = {} }: Setup = {}) => {
  const attacks = weapon.attacks.map((attack) => ({ ...attack, statusChance: 0.2 }));
  const change = melee === false ? { attacks } : { attacks, melee: { ...MELEE, ...melee } };
  const ids = modules.map(({ id }) => ({ moduleId: id }));
  const scenario = makeScenario(ids, combo === undefined ? {} : { combo });
  return makeLoadout(scenario, makeLibrary(modules, change));
};

/** The weapon's attack, built at the scenario's combo. */
const builtOf = (setup: Setup) => {
  const loadout = loadoutOf(setup);
  return buildAttack(loadout, must(loadout.weapon.attacks[0], 'An attack'));
};

const comboWith = (...effects: readonly object[]) =>
  loadoutOf({ modules: [mod('combo', effects)] }).combo;

describe('the combo multiplier (the wiki’s Melee Combo)', () => {
  it.each([
    [0, 1],
    [19, 1],
    [20, 2],
    [39.9, 2],
    [120, 7],
    [219, 11],
    [220, 12],
    [1000, 12],
  ])('is %sx at %s hits', (count, multiplier) => {
    expect(comboMultiplier(count)).toBe(multiplier);
  });

  it('goes on to 13x at 240 hits on a weapon that allows it: Venka Prime', () => {
    expect(comboMultiplier(240, 13)).toBe(13);
    expect(loadoutOf({ melee: { comboMost: 13 } }).combo?.most).toBe(13);
  });
});

describe('the count a heavy attack keeps (T-15)', () => {
  it.each([
    [47, 29],
    [37, 23],
    [76, 46],
  ])('at 60%% keeps %s as %s, rounded up', (count, kept) => {
    expect(keptCount(count * 0.6, true)).toBe(kept);
  });

  it('keeps a share that is whole as it is, though floats make it a hair more', () => {
    expect(keptCount(50 * 0.1 * 6, true)).toBe(30);
  });

  it('keeps the share as it is without heavyKeepsWholeCount', () => {
    expect(keptCount(28.2, false)).toBe(28.2);
  });
});

describe('a melee weapon’s combo', () => {
  it('starts at the scenario’s count, and at none without one', () => {
    expect(loadoutOf({ combo: 120 }).combo?.count).toBe(120);
    expect(loadoutOf().combo).toEqual({
      ...{ count: 0, initial: 0, duration: 5 },
      ...{ chance: 0, efficiency: 0, most: 12 },
    });
  });

  it('is never below the initial combo, which mods raise: Corrupt Charge’s 30', () => {
    const initial = add('combo.initial', 30, { op: 'ADD' });
    expect(comboWith(initial)?.initial).toBe(30);
    const loadout = loadoutOf({ modules: [mod('charge', [initial])], combo: 10 });
    expect(loadout.combo?.count).toBe(30);
  });

  it('lasts the weapon’s duration and the seconds mods add, and at least 0.1 s', () => {
    expect(comboWith(add('combo.duration', 12, { op: 'ADD' }))?.duration).toBe(17);
    expect(comboWith(add('combo.duration', -6, { op: 'ADD' }))?.duration).toBe(0.1);
  });

  it('loses Corrupt Charge’s 50% of the weapon’s own duration, before the seconds mods add', () => {
    const corrupt = add('combo.duration', -0.5);
    expect(comboWith(corrupt, add('combo.duration', 12, { op: 'ADD' }))?.duration).toBe(14.5);
  });

  it('keeps Heavy Attack Efficiency’s share, at most 90%', () => {
    expect(comboWith(add('heavy.efficiency', 0.4, { op: 'ADD' }))?.efficiency).toBe(0.4);
    expect(comboWith(add('heavy.efficiency', 1.2, { op: 'ADD' }))?.efficiency).toBe(0.9);
  });

  it('has the combo chance mods add', () => {
    expect(comboWith(add('combo.chance', 0.4, { op: 'ADD' }))?.chance).toBe(0.4);
  });

  it('is none on a gun, whose hits are at no combo', () => {
    expect(loadoutOf({ combo: 120, melee: false }).combo).toBeUndefined();
    expect(builtOf({ combo: 120, melee: false }).combo).toBeUndefined();
  });
});

describe('a melee weapon’s hits (the wiki’s Blood Rush and Weeping Wounds)', () => {
  const perTier = (bucket: string) => add(bucket, { value: 0.4, times: ['comboTier'] });
  const rush = mod('blood-rush', [perTier('crit.chanceCombo')]);
  const wounds = mod('weeping-wounds', [perTier('status.chanceCombo')]);
  const trueSteel = mod('true-steel', [add('crit.chance', 1.2)]);
  const voltaic = mod('voltaic-strike', [add('status.chance', 0.6)]);
  const modules = [rush, wounds, trueSteel, voltaic];

  it('are at the multiplier of the combo count', () => {
    expect(builtOf({ combo: 60 }).combo).toBe(4);
    expect(builtOf({}).combo).toBe(1);
  });

  it('blood rush crit chance at 4x combo is 68%: 20% × (1 + 1.2 + 0.4 × 3)', () => {
    expect(builtOf({ modules, combo: 60 }).stats.critChance.value).toBeCloseTo(0.68, 12);
  });

  it('weeping wounds status chance at 4x combo is 56%: 20% × (1 + 0.6 + 0.4 × 3)', () => {
    expect(builtOf({ modules, combo: 60 }).stats.statusChance.value).toBeCloseTo(0.56, 12);
  });

  it('take nothing from either below 2x', () => {
    const { critChance, statusChance } = builtOf({ modules, combo: 19 }).stats;
    expect([critChance.value, statusChance.value]).toEqual([0.2 * 2.2, 0.2 * 1.6]);
  });
});

describe('a sniper rifle’s combo duration (the wiki’s Harkonar Scope)', () => {
  const sniperOf = (modules: readonly { readonly id: string }[]) => {
    const scenario = makeScenario(
      modules.map(({ id }) => ({ moduleId: id })),
      { aiming: true },
    );
    const change = { sniperCombo: { minHits: 5, reset: 2 } };
    return makeLoadout(scenario, makeLibrary(modules, change)).sniper;
  };

  it('is the weapon’s 2 s with no mods', () => {
    expect(sniperOf([])?.reset).toBe(2);
  });

  it('is 14 s with Harkonar Scope’s +12 s', () => {
    expect(sniperOf([mod('harkonar', [add('combo.duration', 12, { op: 'ADD' })])])?.reset).toBe(14);
  });
});
