import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';

import { realLibrary as library } from './realAttack.ts';

/** Exalted Umbra Blade's normal attack at a level 1 Lancer this far away: its blade hit and wave. */
const swingAt = (distance: number) => {
  const build = { ...scenario.build, weaponId: 'exalted-umbra-blade', attackId: 'normal' };
  const enemy = { ...scenario.enemy, id: 'lancer', level: 1 };
  const metrics = buildMetrics(
    scenarioSchema.parse({ ...scenario, build, enemy, distance, aim: { head: 0, body: 1 } }),
    library,
  );
  const shots = must(metrics.byAttack[0], 'The normal attack').shots;
  return shots.map(({ attackId, shot }) => ({ attackId, damage: shot.hits[0]?.hit.total ?? 0 }));
};

describe("Exalted Blade's energy waves (the wiki's Exalted Blade page, ABA-94)", () => {
  it('come off each normal attack, with its damage', () => {
    const [blade, wave] = swingAt(0);
    expect([blade?.attackId, wave?.attackId]).toEqual(['normal', 'wave']);
    expect(wave?.damage).toBeCloseTo(blade?.damage ?? 0, 9);
  });

  it('fall off linearly to nothing over 75 m (T-86)', () => {
    const near = must(swingAt(0)[1], 'A wave').damage;
    expect(must(swingAt(37.5)[1], 'A wave').damage / near).toBeCloseTo(0.5, 9);
    expect(must(swingAt(15)[1], 'A wave').damage / near).toBeCloseTo(0.8, 9);
  });
});
