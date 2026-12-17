import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { collectEffects } from '#engine/build/collectEffects.ts';
import { enemyCaps } from '#engine/metrics/enemyCaps.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = {
  readonly weaponId: string;
  readonly shards?: readonly string[];
  readonly mods?: readonly string[];
  readonly build?: object;
  readonly all?: 'on' | 'off';
};

/** A rank 30 weapon at the body of a level 1 Lancer, with its mods, then its shards. */
const scenarioOf = ({ weaponId, shards = [], mods = [], build = {}, all = 'on' }: Setup) =>
  scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      weaponId,
      modules: [...mods, ...shards].map((moduleId) => ({ moduleId })),
      conditionals: { all, overrides: [] },
      ...build,
    },
    enemy: { ...scenario.enemy, id: 'lancer', level: 1 },
    aim: { head: 0, body: 1 },
  });

const statsOf = (setup: Setup) =>
  must(buildMetrics(scenarioOf(setup), library).byAttack[0], 'An attack').stats;

const perTypeOf = (setup: Setup) => {
  const attack = must(buildMetrics(scenarioOf(setup), library).byAttack[0], 'An attack');
  return must(attack.shots[0]?.shot.hits[0], 'A hit').hit.trace.perType;
};

describe('Archon Shards on weapons (the wiki’s Archon Shard page, ABA-230)', () => {
  it('a Crimson shard’s +25% primary status chance raises a Braton’s, not a Lex’s', () => {
    const shards = ['crimson-shard-primary-status-chance'];
    const braton = statsOf({ weaponId: 'braton' }).statusChance.value;
    expect(statsOf({ weaponId: 'braton', shards }).statusChance.value).toBeCloseTo(braton * 1.25);
    const lex = statsOf({ weaponId: 'lex' }).statusChance.value;
    expect(statsOf({ weaponId: 'lex', shards }).statusChance.value).toBeCloseTo(lex, 12);
  });

  it('five Tauforged Crimson add +187.5% secondary crit chance, beside Pistol Gambit’s +120%', () => {
    const lex = statsOf({ weaponId: 'lex' }).critChance.value;
    const shards = Array.from(
      { length: 5 },
      () => 'tauforged-crimson-shard-secondary-critical-chance',
    );
    const both = statsOf({ weaponId: 'lex', shards, mods: ['pistol-gambit'] });
    expect(both.critChance.value).toBeCloseTo(lex * (1 + 1.875 + 1.2), 12);
  });

  it('Topaz: 50 kills of enemies with Heat, +50% secondary crit chance, set by hand', () => {
    const lex = statsOf({ weaponId: 'lex' }).critChance.value;
    const shards = ['topaz-shard-heat-kill-critical-chance'];
    expect(statsOf({ weaponId: 'lex', shards }).critChance.value).toBeCloseTo(lex * 1.5, 12);
    expect(statsOf({ weaponId: 'lex', shards, all: 'off' }).critChance.value).toBeCloseTo(lex, 12);
  });

  it.each([
    [500, 0.25],
    [501, 0.5],
  ])('Violet: at %i max energy, +%d melee crit damage (doubled over 500)', (maxEnergy, bonus) => {
    const skana = statsOf({ weaponId: 'skana' }).critMultiplier.value;
    const shards = ['violet-shard-melee-critical-damage'];
    const build = { player: { maxEnergy } };
    const violet = statsOf({ weaponId: 'skana', shards, build }).critMultiplier.value;
    expect(violet).toBeCloseTo(skana * (1 + bonus), 12);
  });

  it('Tenet Glaxion: Cold, Heat valence, Toxin modded and Violet Electricity make Gas and Magnetic', () => {
    const perType = perTypeOf({
      weaponId: 'tenet-glaxion',
      mods: ['infected-clip'],
      shards: ['violet-shard-primary-electricity'],
      build: { progenitor: { element: 'heat', pct: 0.6 } },
    });
    expect([...perType.keys()].sort()).toEqual(['gas', 'magnetic']);
  });

  it('Emerald: +2 Corrosion stacks, or +3 Tauforged, on what the enemy can carry', () => {
    const moreOf = (shards: readonly string[]) => {
      const parsed = scenarioOf({ weaponId: 'braton', shards });
      const collected = collectEffects(parsed, library);
      return enemyCaps(parsed, { library, collected }).more?.get('corrosion');
    };
    expect(moreOf(['emerald-shard-corrosion-max-stacks'])).toBe(2);
    expect(moreOf(['tauforged-emerald-shard-corrosion-max-stacks'])).toBe(3);
  });

  it('every colour has a plain and a Tauforged shard of each bonus', () => {
    const shards = [...library.modules.values()].filter(({ kind }) => kind === 'shard');
    const plain = shards.filter(({ shard }) => shard?.tauforged !== true).map(({ id }) => id);
    const tauforged = shards.filter(({ shard }) => shard?.tauforged === true).map(({ id }) => id);
    expect(tauforged).toEqual(plain.map((id) => `tauforged-${id}`));
    expect(new Set(shards.map(({ shard }) => shard?.colour)).size).toBe(6);
  });
});
