import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { makeLoadout } from '#engine/build/loadout.ts';
import { reloadCaster } from '#engine/build/reloadByCast.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

type Setup = {
  readonly weaponId: string;
  readonly modules?: readonly string[];
  readonly abilityStrength?: number;
  /** The stacks of the first module's switch on this trigger. Absent: every switch at its most. */
  readonly stacks?: { readonly trigger: string; readonly stacks: number };
  readonly reloadByCast?: boolean;
};

/** A weapon on the body of a level 1 neutral dummy, every switch on. */
const scenarioOf = ({ weaponId, modules = [], abilityStrength, stacks, reloadByCast }: Setup) => {
  const sourceId = modules[0] ?? '';
  const overrides =
    stacks === undefined
      ? []
      : [{ sourceId, trigger: stacks.trigger, state: { stacks: stacks.stacks } }];
  return scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      weaponId,
      modules: modules.map((moduleId) => ({ moduleId })),
      conditionals: { all: 'on', overrides },
      ...(abilityStrength === undefined ? {} : { abilityStrength }),
      ...(reloadByCast === undefined ? {} : { reloadByCast }),
    },
    enemy: { ...scenario.enemy, id: 'neutral-dummy', level: 1 },
    aim: { head: 0, body: 1 },
  });
};

const baseOf = (setup: Setup) => {
  const attack = must(buildMetrics(scenarioOf(setup), library).byAttack[0], 'An attack');
  const hit = must(attack.shots[0]?.shot.hits[0], 'A hit').hit;
  return hit.trace.factors.find(({ name }) => name === 'base')?.value ?? 0;
};

describe('Accumulating Whipclaw (its page, ABA-543)', () => {
  const whipclaw = (modules: readonly string[] = [], stacks?: number) =>
    baseOf({
      weaponId: 'whipclaw',
      modules,
      abilityStrength: 1.5,
      ...(stacks === undefined ? {} : { stacks: { trigger: 'onHit', stacks } }),
    });

  it('adds +35% a stack to the strength’s multiplier, up to 10: ×1.5 becomes ×5', () => {
    expect(whipclaw(['accumulating-whipclaw']) / whipclaw()).toBeCloseTo((1.5 + 3.5) / 1.5, 9);
  });

  it('adds +105% at 3 stacks, not ×(1 + 105%) on top of the strength', () => {
    const three = whipclaw(['accumulating-whipclaw'], 3);
    expect(three / whipclaw()).toBeCloseTo((1.5 + 1.05) / 1.5, 9);
  });
});

describe('Surging Dash (its page, ABA-543)', () => {
  const onCast = (abilityStrength: number, enemies: number) =>
    makeLoadout(
      scenarioOf({
        weaponId: 'skana',
        modules: ['surging-dash'],
        abilityStrength,
        stacks: { trigger: 'perEnemyAffected', stacks: enemies },
      }),
      library,
    ).combo?.onCast;

  it('adds 9 combo hits for each enemy a Slash Dash hits: its 8 and Slash Dash’s own', () => {
    expect(onCast(1, 1)).toBe(9);
    expect(onCast(1, 3)).toBe(27);
  });

  it('gives 15 at Umbral Intensify’s 177% strength, as its page says: 8 × 1.77 in whole hits, and 1', () => {
    expect(onCast(1.77, 1)).toBe(15);
  });
});

describe('Blood Forge (its page, ABA-543)', () => {
  const casterOf = (weaponId: string, reloadByCast: boolean) =>
    reloadCaster(
      makeLoadout(scenarioOf({ weaponId, modules: ['blood-forge'], reloadByCast }), library),
    );

  it('is cast in place of a reload where the build says so, on a primary or a secondary', () => {
    expect(casterOf('braton', true)).toEqual({ id: 'blood-forge', name: 'Blood Forge' });
    expect(casterOf('lato', true)?.id).toBe('blood-forge');
    expect(casterOf('braton', false)).toBeUndefined();
  });
});
