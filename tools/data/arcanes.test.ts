import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import type { Module } from '#data/schema/module.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';
import { SEED_ARCANES } from './seedModules.ts';

const arcanes = [...library.modules.values()].filter(({ kind }) => kind === 'arcane');
const seeds = SEED_ARCANES.map((id) => must(library.modules.get(id), `No seed arcane "${id}"`));

/** What turns an effect on: its trigger and stacks, or always. */
const onOf = (condition: Module['effects'][number]['condition']) => {
  const { trigger = 'always', stacks } = condition ?? {};
  return stacks === undefined ? trigger : `${trigger} ${JSON.stringify(stacks)}`;
};

const describeArcane = ({ name, rank, compat, effects, inflicts = [] }: Module) =>
  [
    `${name} r${rank?.max ?? '-'} ${compat.slots.join(' ')}`,
    ...inflicts.map(({ onProc, status, count }) => `inflicts ${count} ${status} on ${onProc}`),
    ...effects.map(({ bucket, op, value, condition, filter, fromRank }) => {
      const on = `${onOf(condition)}${fromRank === undefined ? '' : ` from r${String(fromRank)}`}`;
      const only = filter?.attackTags === undefined ? '' : ` [${filter.attackTags.join(' ')}]`;
      const except =
        filter?.exceptTags === undefined ? '' : ` not [${filter.exceptTags.join(' ')}]`;
      return `${bucket} ${op} ${JSON.stringify(value)} on ${on}${only}${except}`;
    }),
  ].join(' | ');

type Setup = { readonly weaponId?: string; readonly modules?: readonly object[] };

/** A rank 30 weapon, a Braton unless named, at the body of a level 1 Lancer, every switch on. */
const attackOf = ({ weaponId = 'braton', modules = [] }: Setup) => {
  const conditionals = { all: 'on', overrides: [] };
  const metrics = buildMetrics(
    scenarioSchema.parse({
      ...scenario,
      build: { ...scenario.build, weaponId, modules, conditionals },
      enemy: { ...scenario.enemy, id: 'lancer', level: 1 },
      aim: { head: 0, body: 1 },
    }),
    library,
  );
  return must(metrics.byAttack[0], 'An attack');
};

const hitOf = (setup: Setup) => must(attackOf(setup).shots[0]?.shot.hits[0], 'A hit').hit;

const baseOf = (setup: Setup) =>
  hitOf(setup).trace.factors.find(({ name }) => name === 'base')?.value ?? 0;
const critShare = (setup: Setup) =>
  hitOf(setup).tiers.reduce((sum, { tier, chance }) => (tier > 0 ? sum + chance : sum), 0);
const id = (moduleId: string) => [{ moduleId }];

describe('the arcanes (BIBLE §13, ABA-126)', () => {
  it("have the wiki's max-rank stats", () => {
    expect(seeds.map(describeArcane)).toMatchInlineSnapshot(`
      [
        "Melee Duplicate r5 melee",
        "Melee Crescendo r5 melee | combo.initial ADD 6 on onFinisherKill {"max":40,"perTrigger":1,"decay":"all"}",
        "Primary Merciless r5 primary | damage.base STACKING_MULTIPLY 0.3 on onKill {"max":12,"perTrigger":1,"decay":"stepped","duration":4} | reload STACKING_MULTIPLY 0.3 on always from r5",
        "Primary Deadhead r5 primary | damage.base STACKING_MULTIPLY 1.2 on onWeakPointKill {"max":3,"perTrigger":1,"decay":"stepped","duration":24} | headshot.damage STACKING_MULTIPLY 0.3 on always from r5",
        "Primary Dexterity r5 primary | damage.base STACKING_MULTIPLY 0.6 on onMeleeKill {"max":6,"perTrigger":1,"decay":"stepped","duration":20}",
        "Primary Frostbite r5 primary | crit.damage STACKING_MULTIPLY 0.03 on onStatus:cold {"max":40,"perTrigger":1,"decay":"all","duration":12} | multishot STACKING_MULTIPLY 0.0225 on onStatus:cold {"max":40,"perTrigger":1,"decay":"all","duration":12}",
        "Primary Blight r5 primary | crit.damage STACKING_MULTIPLY 0.036 on onStatus:toxin {"max":40,"perTrigger":1,"decay":"all","duration":12} | multishot STACKING_MULTIPLY 0.018 on onStatus:toxin {"max":40,"perTrigger":1,"decay":"all","duration":12}",
        "Secondary Merciless r5 secondary | damage.base STACKING_MULTIPLY 0.3 on onKill {"max":12,"perTrigger":1,"decay":"stepped","duration":4} | reload STACKING_MULTIPLY 0.3 on always from r5",
        "Secondary Deadhead r5 secondary | damage.base STACKING_MULTIPLY 1.2 on onWeakPointKill {"max":3,"perTrigger":1,"decay":"stepped","duration":24} | headshot.damage STACKING_MULTIPLY 0.3 on always from r5",
        "Secondary Dexterity r5 secondary | damage.base STACKING_MULTIPLY 0.6 on onMeleeKill {"max":6,"perTrigger":1,"decay":"stepped","duration":20}",
        "Cascadia Flare r5 secondary | damage.base STACKING_MULTIPLY 0.12 on onStatus:heat {"max":40,"perTrigger":1,"decay":"all","duration":10}",
        "Secondary Cryogenic r5 secondary | inflicts 3 freeze on weakened",
        "Arcane Rage r5 primary | damage.base STACKING_MULTIPLY 1.8 on onHeadshot {"max":1,"perTrigger":1,"chance":0.15,"decay":"all","duration":24} [primary]",
        "Arcane Precision r5 secondary | damage.base STACKING_MULTIPLY 3 on onWeakPointHit {"max":1,"perTrigger":1,"decay":"all","duration":18} [secondary]",
        "Arcane Fury r5 melee | damage.base STACKING_MULTIPLY 1.8 on onCrit {"max":1,"perTrigger":1,"chance":0.6,"decay":"all","duration":18} [melee]",
        "Arcane Rise r5 primary | damage.base STACKING_MULTIPLY 1.5 on onReload {"max":1,"perTrigger":1,"chance":0.6,"decay":"all","duration":24} [primary]",
        "Arcane Awakening r5 secondary | damage.base STACKING_MULTIPLY 1.5 on onReload {"max":1,"perTrigger":1,"chance":0.6,"decay":"all","duration":24} [secondary]",
        "Arcane Primary Charger r5 primary | damage.base STACKING_MULTIPLY 3 on onMeleeKill {"max":1,"perTrigger":1,"chance":0.3,"decay":"all","duration":12} [primary]",
        "Arcane Acceleration r5 primary | fireRate.undoubled STACKING_MULTIPLY 0.9 on onCrit {"max":1,"perTrigger":1,"chance":0.3,"decay":"all","duration":9} [primary] not [shotgun]",
        "Arcane Velocity r5 secondary | fireRate STACKING_MULTIPLY 1.2 on onCrit {"max":1,"perTrigger":1,"chance":0.9,"decay":"all","duration":9} [secondary]",
        "Arcane Tempo r5 primary | fireRate STACKING_MULTIPLY 0.9 on onCrit {"max":1,"perTrigger":1,"chance":0.15,"decay":"all","duration":12} [shotgun]",
        "Arcane Avenger r5 primary secondary melee | crit.chanceFlat ADD 0.45 on onDamaged {"max":1,"perTrigger":1,"chance":0.21,"decay":"all","duration":12} [primary secondary melee]",
        "Arcane Arachne r5 primary secondary | damage.final.arachne MULTIPLY 1.5 on onWallLatch {"max":1,"perTrigger":1,"decay":"all","duration":30} [primary secondary]",
      ]
    `);
  });

  it('come from the official wiki, checked against one version', () => {
    for (const { source } of arcanes) expect(source).toMatch(/^https:\/\/wiki\.warframe\.com\/w\//);
    expect(new Set(arcanes.map(({ gameVersion }) => gameVersion))).toEqual(new Set(['45.0.3']));
  });
});

describe('arcanes at their most stacks, on a Braton', () => {
  const plain = baseOf({});

  it('Primary Merciless: 12 stacks of +30% add to Serration in the base', () => {
    const both = baseOf({ modules: [...id('serration'), ...id('primary-merciless')] });
    expect(both / plain).toBeCloseTo(1 + 1.65 + 3.6, 9);
  });

  it('Arcane Rage: +180% on primary weapons, and nothing on melee', () => {
    expect(baseOf({ modules: id('arcane-rage') }) / plain).toBeCloseTo(2.8, 9);
    const gram = { weaponId: 'gram-prime' };
    expect(baseOf({ ...gram, modules: id('arcane-rage') })).toBeCloseTo(baseOf(gram), 12);
  });

  it('Arcane Arachne: × 2.5 on primary and secondary weapons, a final factor of its own', () => {
    const final = hitOf({ modules: id('arcane-arachne') }).trace.factors.find(
      ({ name }) => name === 'final.arachne',
    );
    expect(final?.value).toBeCloseTo(2.5, 12);
    const both = baseOf({ modules: [...id('serration'), ...id('arcane-arachne')] });
    expect(both / plain).toBeCloseTo(2.65, 9);
  });

  it('Arcane Avenger: +45% crit chance, flat, after mods', () => {
    expect(critShare({ modules: id('arcane-avenger') })).toBeCloseTo(0.12 + 0.45, 9);
  });

  it('Primary Frostbite: 40 stacks of +3% crit damage and +2.25% multishot', () => {
    const { stats } = attackOf({ modules: id('primary-frostbite') });
    expect(stats.multishot.value).toBeCloseTo(1.9, 9);
    expect(stats.critMultiplier.value / attackOf({}).stats.critMultiplier.value).toBeCloseTo(
      2.2,
      2,
    );
  });
});

describe('the fire rate arcanes and Melee Crescendo (BIBLE §9, §13, ABA-128)', () => {
  const fireRate = (weaponId: string, modules: readonly object[]) =>
    attackOf({ weaponId, modules }).stats.fireRate.value /
    attackOf({ weaponId }).stats.fireRate.value;

  it.each([
    ['arcane-acceleration', 'braton', 1.9],
    ['arcane-acceleration', 'hek', 1],
    ['arcane-acceleration', 'lex', 1],
    ['arcane-tempo', 'hek', 1.9],
    ['arcane-tempo', 'braton', 1],
    ['arcane-velocity', 'lex', 2.2],
    ['arcane-velocity', 'braton', 1],
  ])('%s on a %s: × %s fire rate', (arcane, weaponId, times) => {
    expect(fireRate(weaponId, id(arcane))).toBeCloseTo(times, 9);
  });

  it("Arcane Acceleration isn't doubled on a bow, as Vigilante Fervor is", () => {
    const fervor = must(library.modules.get('vigilante-fervor'), 'Vigilante Fervor').effects[0];
    const bonus = typeof fervor?.value === 'number' ? fervor.value : Number.NaN;
    const both = [...id('vigilante-fervor'), ...id('arcane-acceleration')];
    expect(fireRate('paris', both)).toBeCloseTo(1 + 2 * bonus + 0.9, 9);
  });

  it('Melee Crescendo: 6 initial combo a finisher kill, 40 at most, puts a Heat Dagger at 12x', () => {
    const comboOf = (modules: readonly object[]) =>
      hitOf({ weaponId: 'heat-dagger', modules }).trace.combo;
    expect(comboOf(id('melee-crescendo'))).toBe(12);
    expect(comboOf([])).toBe(1);
  });
});

describe('a chance trigger in a fight', () => {
  /** A Braton with Arcane Rise switched off, until its first reload, at a level 200 Heavy Gunner. */
  const riseStacks = () => {
    const build = { ...scenario.build, weaponId: 'braton', modules: id('arcane-rise') };
    const enemy = { id: 'heavy-gunner', level: 200, steelPath: false, modifiers: [] };
    const fight = { ...scenario, build, enemy, aim: { head: 0, body: 1 }, duration: 10 };
    const { trace } = simulate(scenarioSchema.parse(fight), library);
    return trace.map(
      ({ switches = [] }) => switches.find(({ trigger }) => trigger === 'onReload')?.stacks,
    );
  };

  it('Arcane Rise: none before the first reload, 60% of a stack after it, in expected value', () => {
    const stacks = riseStacks();
    expect(stacks[0]).toBe(0);
    expect(stacks.at(-1)).toBeCloseTo(0.6, 12);
  });
});

describe('Secondary Cryogenic (BIBLE §13, ABA-129)', () => {
  /** A Lex at the body of a level 200 Heavy Gunner, for 5 s. */
  const traceOf = (modules: readonly object[], mode: 'expected' | 'montecarlo' = 'expected') => {
    const build = { ...scenario.build, weaponId: 'lex', modules };
    const enemy = { id: 'heavy-gunner', level: 200, steelPath: false, modifiers: [] };
    // A drawn fight long enough to roll Puncture procs, however the seed falls.
    const duration = mode === 'montecarlo' ? 20 : 5;
    const fight = { ...scenario, build, enemy, aim: { head: 0, body: 1 }, duration, mode };
    return simulate(scenarioSchema.parse(fight), library).trace;
  };
  const critOf = (hit: { readonly factors: readonly { name: string; value: number }[] }) =>
    hit.factors.find(({ name }) => name === 'crit')?.value ?? Number.NaN;
  const CRYOGENIC = id('secondary-cryogenic');

  it('inflicts 3 Cold for each Puncture proc, on all within 15 m, which crit the next shot harder', () => {
    const [first, second] = traceOf(CRYOGENIC);
    const punctures = first?.procs.find(({ status }) => status === 'weakened')?.count ?? 0;
    const source = { id: 'secondary-cryogenic', name: 'Secondary Cryogenic' };
    expect(punctures).toBeGreaterThan(0);
    const freeze = { status: 'freeze', count: 3 * punctures, source, reach: 15 };
    expect(first?.inflicted).toEqual([freeze]);
    const plain = must(traceOf([])[1], 'A second hit');
    expect(critOf(must(second, 'A second hit'))).toBeGreaterThan(critOf(plain));
  });

  it('inflicts whole stacks in Monte Carlo, 3 for each Puncture proc', () => {
    const inflicted = traceOf(CRYOGENIC, 'montecarlo').flatMap(({ inflicted = [] }) => inflicted);
    const counts = inflicted.map(({ count }) => count);
    expect(counts.length).toBeGreaterThan(0);
    for (const count of counts) expect(count % 3).toBe(0);
  });
});
