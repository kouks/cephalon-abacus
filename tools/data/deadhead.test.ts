import { expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

/** A Braton's headshot on a level 1 Lancer, with Primary Deadhead at this rank, its stacks off. */
const headFactor = (rank?: number) => {
  const modules = rank === undefined ? [] : [{ moduleId: 'primary-deadhead', rank }];
  const metrics = buildMetrics(
    scenarioSchema.parse({
      ...scenario,
      build: { ...scenario.build, weaponId: 'braton', modules },
      enemy: { ...scenario.enemy, id: 'lancer', level: 1 },
      aim: { head: 1, body: 0 },
    }),
    library,
  );
  const { hit } = must(metrics.byAttack[0]?.shots[0]?.shot.hits[0], 'A hit');
  return hit.trace.factors.find(({ name }) => name === 'bodyPart')?.value ?? 0;
};

it('gives Primary Deadhead’s +30% headshot multiplier at max rank alone (T-90, ABA-149)', () => {
  expect(headFactor(5)).toBeCloseTo(headFactor() * 1.3, 9);
  expect(headFactor(4)).toBe(headFactor());
});
