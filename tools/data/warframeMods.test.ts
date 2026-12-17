import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import type { DamageType } from '#data/schema/damageType.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { makeLoadout } from '#engine/build/loadout.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Override = { readonly sourceId: string; readonly trigger: string; readonly stacks: number };

type Setup = {
  readonly weaponId?: string;
  readonly modules?: readonly string[];
  readonly abilityStrength?: number;
  readonly stacks?: Override;
  readonly attackId?: string;
  readonly enemyId?: string;
};

/** A rank 30 weapon, a Braton unless named, on the body of a level 1 neutral dummy. */
const scenarioOf = (setup: Setup) => {
  const { weaponId = 'braton', modules = [], abilityStrength, stacks } = setup;
  const overrides =
    stacks === undefined
      ? []
      : [{ sourceId: stacks.sourceId, trigger: stacks.trigger, state: { stacks: stacks.stacks } }];
  return scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      weaponId,
      modules: modules.map((moduleId) => ({ moduleId })),
      conditionals: { all: 'on', overrides },
      ...(abilityStrength === undefined ? {} : { abilityStrength }),
    },
    enemy: { ...scenario.enemy, id: setup.enemyId ?? 'neutral-dummy', level: 1 },
    aim: { head: 0, body: 1 },
  });
};

const attackOf = (setup: Setup) => {
  const attacks = buildMetrics(scenarioOf(setup), library).byAttack;
  const { attackId } = setup;
  return must(
    attackId === undefined ? attacks[0] : attacks.find((each) => each.attackId === attackId),
    attackId ?? 'An attack',
  );
};

const hitOf = (setup: Setup) => must(attackOf(setup).shots[0]?.shot.hits[0], 'A hit').hit;
const factorOf = (setup: Setup, name: string) =>
  hitOf(setup).trace.factors.find((factor) => factor.name === name)?.value ?? 1;

type Read = (setup: Setup) => number;

const base: Read = (setup) => factorOf(setup, 'base');
const fireRate: Read = (setup) => attackOf(setup).stats.fireRate.value;
const reloadSpeed: Read = (setup) => 1 / must(attackOf(setup).stats.reloadTime, 'A reload').value;
const statusChance: Read = (setup) => attackOf(setup).stats.statusChance.value;
const critMultiplier: Read = (setup) => attackOf(setup).stats.critMultiplier.value;
const critChance: Read = (setup) => hitOf(setup).crit.chance.value;
const perShot: Read = (setup) => attackOf(setup).perShot;

/** What the setup reads with its modules, over what the same weapon reads without them. */
const gain = (read: Read, setup: Setup) => read(setup) / read({ ...setup, modules: [] });

/** A damage type's share of the hit, over its base damage, both at the hit's expected crit. */
const shareOf = (setup: Setup, type: DamageType) => {
  const hit = hitOf(setup);
  const whole = factorOf(setup, 'base') * factorOf(setup, 'crit');
  return (hit.trace.perType.get(type) ?? 0) / whole;
};

const comboOf = (setup: Setup) => must(makeLoadout(scenarioOf(setup), library).combo, 'A combo');

describe('Warframe mods and augments on a stat (their pages, ABA-530)', () => {
  const rows = [
    { id: 'vigorous-swap', on: 'braton', read: base, gain: 2.65 },
    { id: 'vigorous-swap', on: 'regulators', read: base, gain: 1 },
    { id: 'tek-collateral-buff', on: 'braton', read: critMultiplier, gain: 2 },
    { id: 'elusive-retribution', on: 'gram-prime', read: fireRate, gain: 1.3 },
    { id: 'elusive-retribution', on: 'gram-prime', read: critMultiplier, gain: 1.3 },
    { id: 'merulina-guardian', on: 'lex', read: fireRate, gain: 3 },
    { id: 'merulina-guardian', on: 'lex', read: reloadSpeed, gain: 3 },
    { id: 'blazing-glory-rapid', on: 'glory', read: fireRate, gain: 3.5 },
    { id: 'airburst-rounds', on: 'lex', read: base, gain: 6 },
    { id: 'airburst-rounds', on: 'glory', read: base, gain: 6 },
    { id: 'chromatic-blade-heat', on: 'exalted-blade', read: statusChance, gain: 4 },
    { id: 'reactive-storm', on: 'desert-wind', read: statusChance, gain: 3.5 },
    { id: 'razorwing-blitz', on: 'dex-pixia', read: fireRate, gain: 2 },
    { id: 'razorwing-blitz', on: 'diwata', read: fireRate, gain: 2 },
  ];

  it.each(rows)('$id gives a $on x$gain', ({ id, on, read, gain: expected }) => {
    expect(gain(read, { weaponId: on, modules: [id] })).toBeCloseTo(expected, 2);
  });

  it('Chromatic Blade leaves Exalted Blade’s slam as it was', () => {
    const slam = { weaponId: 'exalted-blade', modules: ['chromatic-blade-heat'], attackId: 'slam' };
    expect(gain(statusChance, slam)).toBeCloseTo(1, 9);
    expect(shareOf(slam, 'impact')).toBeCloseTo(1, 2);
  });

  it('Razorwing Blitz: +25% a cast, 4 at most, x strength', () => {
    const stacks = { sourceId: 'razorwing-blitz', trigger: 'onAbilityCast', stacks: 2 };
    const setup = { weaponId: 'dex-pixia', modules: ['razorwing-blitz'], stacks };
    expect(gain(fireRate, { ...setup, abilityStrength: 1.3 })).toBeCloseTo(1 + 0.5 * 1.3, 2);
  });
});

type Share = {
  readonly id: string;
  readonly on: string;
  readonly type: DamageType;
  readonly share: number;
};

describe('the elemental augments: damage that never combines (their pages, ABA-530)', () => {
  const rows: readonly Share[] = [
    { id: 'fireball-frenzy', on: 'braton', type: 'heat', share: 1 },
    { id: 'freeze-force', on: 'braton', type: 'cold', share: 1 },
    { id: 'shock-trooper', on: 'braton', type: 'electricity', share: 1 },
    { id: 'smite-infusion', on: 'braton', type: 'radiation', share: 1 },
    { id: 'venom-dose', on: 'braton', type: 'corrosive', share: 1 },
    { id: 'fireball-frenzy', on: 'exalted-blade', type: 'heat', share: 0 },
    { id: 'thermal-transfer-cold', on: 'braton', type: 'cold', share: 0.75 },
    { id: 'thermal-transfer-heat', on: 'braton', type: 'heat', share: 0.75 },
    { id: 'thermal-transfer-blast', on: 'braton', type: 'blast', share: 1.5 },
    { id: 'valence-formation-gas', on: 'braton', type: 'gas', share: 2 },
    { id: 'blazing-glory', on: 'gram-prime', type: 'heat', share: 2.5 },
  ];

  it.each(rows)('$id gives a $on $share of its base as $type', ({ id, on, type, share }) => {
    expect(shareOf({ weaponId: on, modules: [id] }, type)).toBeCloseTo(share, 1);
  });

  it('Venom Dose at 110% beside Infected Clip: 90 Toxin and 110 Corrosive a 100, apart', () => {
    const setup = { modules: ['infected-clip', 'venom-dose'], abilityStrength: 1.1 };
    expect(shareOf(setup, 'toxin')).toBeCloseTo(0.9, 1);
    expect(shareOf(setup, 'corrosive')).toBeCloseTo(1.1, 1);
    expect(shareOf(setup, 'viral') + shareOf(setup, 'gas')).toBe(0);
  });

  it('Valence Formation doesn’t take strength, and Fireball Frenzy does', () => {
    const at = (id: string) => ({ modules: [id], abilityStrength: 1.3 });
    expect(shareOf(at('valence-formation-gas'), 'gas')).toBeCloseTo(2, 1);
    expect(shareOf(at('fireball-frenzy'), 'heat')).toBeCloseTo(1.3, 1);
  });
});

describe('Valence Formation and Blazing Glory force their status (their pages, ABA-545)', () => {
  const procsOf = (setup: Setup) =>
    new Map(hitOf(setup).trace.procs.map(({ status, count }) => [status, count]));
  const total = (setup: Setup) => [...procsOf(setup).values()].reduce((sum, n) => sum + n, 0);
  const VALENCE = ['heat', 'cold', 'electricity', 'toxin', 'blast', 'corrosive', 'gas']
    .concat(['magnetic', 'radiation', 'viral'])
    .map((type) => ({ id: `valence-formation-${type}`, on: 'braton', type }));
  const rows = [...VALENCE, { id: 'blazing-glory', on: 'gram-prime', type: 'heat' }];

  it.each(rows)('$id: one $type status on each hit, beside its own', ({ id, on, type }) => {
    const status = must(library.damageTypes.get(type as DamageType)?.proc, type);
    const setup = { weaponId: on, modules: [id] };
    expect(procsOf(setup).get(status)).toBeGreaterThanOrEqual(1);
    expect(total(setup)).toBeCloseTo(total({ weaponId: on }) + 1, 9);
  });
});

describe('Chromatic Blade and Reactive Storm change the damage type (their pages, ABA-544)', () => {
  const blade = (...modules: string[]) => ({ weaponId: 'exalted-blade', modules });
  const wind = (enemyId: string, ...modules: string[]) => ({
    weaponId: 'desert-wind',
    modules: ['reactive-storm', ...modules],
    enemyId,
  });

  it('Chromatic Blade: Exalted Blade’s physical damage is the colour’s, which physical mods miss', () => {
    expect(shareOf(blade('chromatic-blade-toxin'), 'toxin')).toBeCloseTo(1, 2);
    expect(shareOf(blade('chromatic-blade-toxin', 'heavy-trauma'), 'toxin')).toBeCloseTo(1, 2);
    expect(shareOf(blade('chromatic-blade-toxin', 'heavy-trauma'), 'impact')).toBe(0);
  });

  it('Chromatic Blade: its element combines with a modded one, Heat and North Wind’s Cold as Blast', () => {
    const setup = blade('chromatic-blade-heat', 'north-wind');
    expect(shareOf(setup, 'blast')).toBeCloseTo(1.9, 1);
    expect(shareOf(setup, 'heat') + shareOf(setup, 'cold')).toBe(0);
  });

  it('Reactive Storm: Desert Wind’s Impact is a Lancer’s weakness, Corrosive, Impact mods and all', () => {
    const plain = shareOf(wind('arid-lancer'), 'corrosive');
    expect(plain).toBeGreaterThan(0);
    expect(shareOf(wind('arid-lancer'), 'impact')).toBe(0);
    expect(shareOf(wind('arid-lancer', 'heavy-trauma'), 'corrosive') / plain).toBeCloseTo(2.5, 2);
  });

  it('Reactive Storm: its Corrosive doesn’t combine with a modded element', () => {
    const setup = wind('arid-lancer', 'north-wind');
    expect(shareOf(setup, 'corrosive')).toBeGreaterThan(0);
    expect(shareOf(setup, 'cold')).toBeGreaterThan(0);
  });

  it('Reactive Storm: Impact stays Impact on a faction with no weakness its page names', () => {
    expect(shareOf(wind('neutral-dummy'), 'impact')).toBeCloseTo(1, 2);
  });

  it('Reactive Storm’s table names the library’s factions alone', () => {
    const { converts } = must(library.modules.get('reactive-storm'), 'Reactive Storm');
    const table = must(converts, 'its conversion').to;
    const factions = typeof table === 'string' ? [] : Object.keys(table);
    expect(factions.filter((id) => !library.factions.has(id))).toEqual([]);
    expect(factions).toHaveLength(14);
  });
});

describe('Nourish, an ability that adds an element (its page, ABA-553)', () => {
  it('gives +75% Viral × strength, subsumed +45%', () => {
    expect(shareOf({ modules: ['nourish'], abilityStrength: 1.3 }, 'viral')).toBeCloseTo(0.975, 1);
    const subsumed = { modules: ['nourish-subsumed'], abilityStrength: 1.3 };
    expect(shareOf(subsumed, 'viral')).toBeCloseTo(0.585, 1);
  });

  it('adds its Viral to the Viral a Cold and a Toxin mod make', () => {
    const mods = ['cryo-rounds', 'infected-clip'];
    expect(shareOf({ modules: mods }, 'viral')).toBeCloseTo(1.8, 1);
    expect(shareOf({ modules: [...mods, 'nourish'] }, 'viral')).toBeCloseTo(2.55, 1);
  });
});

describe('the pages’ worked examples (ABA-530)', () => {
  it('Thrall Pact: 100 x (1 + 0.25 x 1.3 x 4 + 1.65) = 395', () => {
    const stacks = { sourceId: 'thrall-pact', trigger: 'onAbilityCast', stacks: 4 };
    const setup = { modules: ['serration', 'thrall-pact'], abilityStrength: 1.3, stacks };
    expect(gain(base, setup)).toBeCloseTo(3.95, 2);
  });

  it('Rift Torrent: 100 x (1 + 0.3 x 1.3 x 5 + 1.65)', () => {
    const stacks = { sourceId: 'rift-torrent', trigger: 'perEnemyAffected', stacks: 5 };
    const setup = { modules: ['serration', 'rift-torrent'], abilityStrength: 1.3, stacks };
    expect(gain(base, setup)).toBeCloseTo(1 + 0.3 * 1.3 * 5 + 1.65, 2);
  });

  it('Furious Javelin: 100 x 2.2 x (1 + 0.15 x 1.3 x 5), a multiplier of its own', () => {
    const stacks = { sourceId: 'furious-javelin', trigger: 'perEnemyAffected', stacks: 5 };
    const modules = ['pressure-point', 'furious-javelin'];
    const setup = { weaponId: 'gram-prime', modules, abilityStrength: 1.3, stacks };
    expect(factorOf(setup, 'final.furious-javelin')).toBeCloseTo(1 + 0.15 * 1.3 * 5, 9);
    expect(gain(perShot, setup)).toBeCloseTo(2.2 * 1.975, 2);
  });

  it('Undying Rampage: 100 x (1 + 1.2 + 8) = 1020 at 40 stacks, beside Pressure Point', () => {
    const setup = { weaponId: 'gram-prime', modules: ['pressure-point', 'undying-rampage'] };
    expect(gain(base, setup)).toBeCloseTo(10.2, 2);
  });

  it('Shadow Haze: a Baza Prime with Point Strike at 130%, 28% x 2.5 + 50% x 1.3', () => {
    const setup = { weaponId: 'baza-prime', modules: ['point-strike', 'shadow-haze'] };
    expect(critChance({ ...setup, abilityStrength: 1.3 })).toBeCloseTo(0.28 * 2.5 + 0.65, 9);
    const explosion = { weaponId: 'ogris', modules: ['shadow-haze'], attackId: 'rocket-impact' };
    const blast = must(attackOf(explosion).shots[1]?.shot.hits[0], 'Its explosion').hit;
    expect(blast.crit.chance.value).toBeCloseTo(0.05, 9);
  });

  it('Wrecking Wall: one cast at 164% beside Corrosive Projection strips all armor, as two at 100% do', () => {
    const cast = (casts: number) => ({
      sourceId: 'wrecking-wall',
      trigger: 'onAbilityCast',
      stacks: casts,
    });
    const armor = (setup: Setup) => factorOf({ enemyId: 'lancer', ...setup }, 'armor');
    const projected = ['corrosive-projection', 'wrecking-wall'];
    expect(armor({ modules: projected, abilityStrength: 1.64, stacks: cast(1) })).toBe(1);
    expect(armor({ modules: projected, stacks: cast(1) })).toBeLessThan(1);
    expect(armor({ modules: ['wrecking-wall'], stacks: cast(2) })).toBe(1);
  });
});

describe('the rest (their pages, ABA-530)', () => {
  it('Gastroparesis: an extra Gas hit of 75%, but not in an Incarnon form', () => {
    expect(gain(perShot, { modules: ['gastroparesis'] })).toBeCloseTo(1.75, 9);
    const form = { weaponId: 'laetum', modules: ['gastroparesis'], attackId: 'incarnon-form' };
    expect(gain(perShot, form)).toBeCloseTo(1, 9);
  });

  it('Rising Storm: +10 s of combo, and Blending Talons +100% combo count chance on Garuda’s', () => {
    const gram = { weaponId: 'gram-prime' };
    expect(comboOf({ ...gram, modules: ['rising-storm'] }).duration).toBe(
      comboOf(gram).duration + 10,
    );
    expect(comboOf({ weaponId: 'garuda-talons', modules: ['blending-talons'] }).chance).toBe(1);
  });
});
