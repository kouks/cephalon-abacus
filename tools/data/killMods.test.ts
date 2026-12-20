import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { evaluate, simulate } from '#engine/api.ts';
import { makeLoadout } from '#engine/build/loadout.ts';
import { refillsFor } from '#engine/build/refills.ts';

import { realLibrary as library } from './realAttack.ts';

/** A Grimoire at three Corpus Techs 20 m apart, out of reach of each other's explosions, from no stacks. */
const fightOf = (rank?: number) => {
  const modules = rank === undefined ? [] : [{ moduleId: 'jahu-canticle', rank }];
  const conditionals = { all: 'off', overrides: [] };
  return simulate(
    scenarioSchema.parse({
      ...scenario,
      build: { ...scenario.build, weaponId: 'grimoire', modules, conditionals },
      enemy: { id: 'corpus-tech', level: 30, steelPath: false, modifiers: [] },
      distance: 10,
      duration: 30,
      group: {
        placed: [0, 20, 40].map((x) => ({ id: 'corpus-tech', x, y: 10 })),
        targeting: { rule: 'value' },
      },
    }),
    library,
  );
};

/** The shields the last Tech had left just after the first died, as a share of all it had. */
const shieldsLeft = (rank?: number) => {
  const { enemies } = must(fightOf(rank).timeline.group, 'A group');
  const diedAt = must(enemies[0]?.timeToKill, 'The first died');
  const steps = must(enemies[2], 'The last').layers.shield;
  const most = must(steps[0], 'Its shields').value;
  const after = steps.filter(({ t }) => t <= diedAt).at(-1);
  return must(after, 'Its shields then').value / most;
};

describe('Jahu Canticle (its page, ABA-642)', () => {
  it('takes 5% of all the shields the others have on a kill, 2% at rank 0', () => {
    expect(shieldsLeft()).toBe(1);
    expect(shieldsLeft(3)).toBeCloseTo(0.95, 9);
    expect(shieldsLeft(0)).toBeCloseTo(0.98, 9);
  });

  it('names itself among the armor strips of the hits after a kill', () => {
    const { trace } = fightOf(3);
    const factors = trace.flatMap((hit) => hit.factors);
    const sources = factors.flatMap(({ effects }) => effects);
    expect(sources.some(({ source }) => source.id === 'jahu-canticle')).toBe(true);
  });
});

describe('Overpressured Rounds (its page, ABA-642)', () => {
  it('takes Buckshot’s falloff 120% further after a rifle kill, and the rifle’s nowhere', () => {
    const at = (distance: number, state: object) => {
      const conditionals = {
        all: 'off',
        overrides: [{ sourceId: 'overpressured-rounds', trigger: 'onAltFireKill', ...state }],
      };
      const modules = [{ moduleId: 'overpressured-rounds' }];
      const build = { weaponId: 'efv-5-jupiter', attackId: 'buckshot', modules, conditionals };
      const result = evaluate(
        scenarioSchema.parse({
          ...scenario,
          distance,
          enemy: { id: 'heavy-gunner', level: 150, steelPath: true, modifiers: [] },
          build: { ...scenario.build, ...build },
        }),
        library,
      );
      return result.trace[0]?.factors.find(({ name }) => name === 'falloff')?.value;
    };
    expect(at(8, { state: 'off' })).toBeLessThan(1);
    expect(at(11, { state: 'on' })).toBe(1);
    expect(at(16.5, { state: 'on' })).toBeCloseTo(0.5, 9);
  });

  it('puts 50% of the magazine back on a Buckshot kill, 25% at rank 0, and none on a rifle kill', () => {
    const refillsOf = (attackId: string, rank?: number) => {
      const modules = [
        { moduleId: 'overpressured-rounds', ...(rank === undefined ? {} : { rank }) },
      ];
      const build = { ...scenario.build, weaponId: 'efv-5-jupiter', modules };
      const loadout = makeLoadout(scenarioSchema.parse({ ...scenario, build }), library);
      const attack = must(
        loadout.weapon.attacks.find(({ id }) => id === attackId),
        attackId,
      );
      return refillsFor(loadout, attack).map(({ trigger, share }) => [trigger, share]);
    };
    expect(refillsOf('buckshot')).toEqual([['onKill', 0.5]]);
    expect(refillsOf('buckshot', 0)).toEqual([['onKill', 0.25]]);
    expect(refillsOf('auto')).toEqual([]);
  });
});
