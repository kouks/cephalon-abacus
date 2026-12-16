import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = { readonly weaponId: string; readonly modules?: readonly string[] };

/** A rank 30 weapon's first attack at the body of a level 1 Lancer, every switch at its most. */
const attackOf = ({ weaponId, modules = [] }: Setup) => {
  const build = {
    ...scenario.build,
    weaponId,
    modules: modules.map((moduleId) => ({ moduleId })),
    conditionals: { all: 'on', overrides: [] },
  };
  const enemy = { ...scenario.enemy, id: 'lancer', level: 1 };
  const parsed = scenarioSchema.parse({ ...scenario, build, enemy, aim: { head: 0, body: 1 } });
  return must(buildMetrics(parsed, library).byAttack[0], 'An attack');
};

const hitOf = (setup: Setup) => must(attackOf(setup).shots[0]?.shot.hits[0], 'A hit').hit;

describe('Arcane Pistoleer: infinite ammo, past the 75% cap (its page, ABA-451)', () => {
  it('a Lex spends no ammo, so it never reloads, while a Lex without it does', () => {
    const { stats, rates } = attackOf({ weaponId: 'lex', modules: ['arcane-pistoleer'] });
    expect(stats.ammoEfficiency.value).toBe(1);
    expect(rates.shotsPerMagazine).toBe(Number.POSITIVE_INFINITY);
    expect(rates.shootingProportion).toBe(1);
    expect(attackOf({ weaponId: 'lex' }).rates.shootingProportion).toBeLessThan(1);
  });

  it('a Braton too, where the switch says a secondary made the kill', () => {
    const { stats } = attackOf({ weaponId: 'braton', modules: ['arcane-pistoleer'] });
    expect(stats.ammoEfficiency.value).toBe(1);
  });

  it('Zid-An Haras and Akimbo Slip Shot add up under the cap: 0.48, then 0.75', () => {
    const haras = attackOf({ weaponId: 'akbolto', modules: ['zid-an-haras'] });
    expect(haras.stats.ammoEfficiency.value).toBeCloseTo(0.48, 12);
    const both = attackOf({ weaponId: 'akbolto', modules: ['zid-an-haras', 'akimbo-slip-shot'] });
    expect(both.stats.ammoEfficiency.value).toBeCloseTo(0.75, 12);
  });
});

describe('Arcane Thermodynamic and Zid-An Uskos: elements that never combine (ABA-451)', () => {
  it('10 orbs of each: +240% Cold and +240% Heat, which stay apart, not Blast', () => {
    const { trace } = hitOf({ weaponId: 'braton', modules: ['arcane-thermodynamic'] });
    const cold = must(trace.perType.get('cold'), 'Cold');
    expect(trace.perType.get('heat')).toBeCloseTo(cold, 9);
    expect(trace.perType.has('blast')).toBe(false);
  });

  it('Uskos: 105 kills of 2.4% Heat stop at 250% on a Lex, not 252%: Thermodynamic’s 240% × 2.5 ÷ 2.4', () => {
    const heatOf = (moduleId: string) =>
      must(hitOf({ weaponId: 'lex', modules: [moduleId] }).trace.perType.get('heat'), 'Heat');
    expect(heatOf('zid-an-uskos') / heatOf('arcane-thermodynamic')).toBeCloseTo(2.5 / 2.4, 2);
  });
});

describe('Zid-An Asheir: status chance a Tauron Strike hit (ABA-451)', () => {
  it('50 enemies hit: +300%, added to mods', () => {
    const plain = attackOf({ weaponId: 'braton' }).stats.statusChance.value;
    const asheir = attackOf({ weaponId: 'braton', modules: ['zid-an-asheir'] });
    expect(asheir.stats.statusChance.value).toBeCloseTo(plain * 4, 12);
  });
});

/** A factor Magus Aggress is among the sources of. */
const isAggressed = ({ effects }: { readonly effects: readonly { source: { id: string } }[] }) =>
  effects.some(({ source }) => source.id === 'magus-aggress');

/** The times of the hits Magus Aggress raises, in a 10 s fight of a melee weapon. */
const aggressedOf = (weaponId: string) => {
  const modules = [{ moduleId: 'magus-aggress' }];
  const conditionals = { all: 'on', overrides: [] };
  const build = { ...scenario.build, weaponId, modules, conditionals };
  const enemy = { id: 'heavy-gunner', level: 100, steelPath: false, modifiers: [] };
  const fight = { ...scenario, build, enemy, aim: { head: 0, body: 1 }, duration: 10 };
  const { trace } = simulate(scenarioSchema.parse(fight), library);
  return {
    hits: trace.length,
    raised: trace.filter(({ factors }) => factors.some(isAggressed)).map(({ t }) => t.toFixed(3)),
  };
};

describe('Magus Aggress: +300% crit damage for 4 attacks (its page, ABA-451)', () => {
  it('raises a Gram’s first 4 attacks, and none after', () => {
    const { hits, raised } = aggressedOf('gram');
    expect(hits).toBeGreaterThan(4);
    expect(raised).toEqual(['0.000', '1.053', '2.105', '3.158']);
  });

  it('a hammer’s too, and none of a sword’s', () => {
    expect(aggressedOf('fragor').raised).toHaveLength(4);
    expect(aggressedOf('broken-war').raised).toEqual([]);
  });
});
