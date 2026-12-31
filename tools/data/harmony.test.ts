import { expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { simulate } from '#engine/api.ts';

import { realLibrary as library } from './realAttack.ts';

/** A Harmony's heavy attacks on a dummy no status is on, with these modules at max rank. */
const heavies = (modules: readonly string[]) => {
  const asked = {
    ...scenario,
    build: {
      ...scenario.build,
      weaponId: 'harmony',
      attackId: 'heavy',
      modules: modules.map((moduleId) => ({ moduleId })),
    },
    enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] },
    aim: { head: 0, body: 1 },
    ...{ distance: 1, duration: 1.5, mode: 'expected' },
  };
  return simulate(scenarioSchema.parse(asked), library);
};

/** The Slash stacks of the first heavy attack, its extra hits' too, in expected value. */
const slashOf = (modules: readonly string[]) => {
  const { trace } = heavies(modules);
  const first = must(trace[0], 'A heavy attack').t;
  return trace
    .filter(({ t }) => t === first)
    .flatMap(({ procs, share = 1 }) => procs.map((proc) => ({ ...proc, share })))
    .filter(({ status }) => status === 'bleed')
    .reduce((sum, { count, share }) => sum + count * share, 0);
};

it('knocks down, so Melee Afflictions adds 6 Slash to its forced 1 (ABA-659)', () => {
  const own = slashOf([]);
  expect(own).toBeGreaterThanOrEqual(1);
  expect(slashOf(['melee-afflictions']) - own).toBeCloseTo(6, 9);
});
