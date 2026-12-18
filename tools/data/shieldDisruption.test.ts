import { describe, expect, it } from 'vitest';

import { must } from '#data/assert.ts';
import { scenarioSchema } from '#data/schema/scenario.ts';
import { scenario } from '#data/testing/fixtures.ts';
import { makeLoadout } from '#engine/build/loadout.ts';
import { buildMetrics } from '#engine/metrics/buildMetrics.ts';
import { setupOf } from '#engine/metrics/fightSetup.ts';
import { EXPECTED_ROLLER } from '#engine/resolve/roller.ts';

import { realLibrary as library } from './realAttack.ts';

/** A Braton against a level 50 enemy, with these modules. */
const parsedOf = (enemyId: string, modules: readonly string[]) =>
  scenarioSchema.parse({
    ...scenario,
    build: {
      ...scenario.build,
      weaponId: 'braton',
      modules: modules.map((moduleId) => ({ moduleId })),
    },
    enemy: { ...scenario.enemy, id: enemyId, level: 50 },
  });

const statsOf = (enemyId: string, modules: readonly string[] = []) =>
  must(buildMetrics(parsedOf(enemyId, modules), library).enemy, 'The enemy has stats');

describe('Shield Disruption: the enemy loses 18% of its shield capacity (ABA-363)', () => {
  it('cuts a Crewman’s whole shield, kept whole again after (T-124)', () => {
    const plain = statsOf('crewman').shield;
    const cut = statsOf('crewman', ['shield-disruption']).shield;
    expect(cut.value).toBe(Math.round(plain.value * 0.82));
    expect(cut.value).toBeLessThan(plain.value);
    expect(cut.terms.at(-2)).toEqual({ name: 'capacity', value: expect.any(Number) as number });
  });

  it('leaves the rest of the enemy, and an enemy without shields, as they are', () => {
    const plain = statsOf('crewman');
    expect(statsOf('crewman', ['shield-disruption']).health).toEqual(plain.health);
    expect(statsOf('crewman', ['shield-disruption']).armor).toEqual(plain.armor);
    expect(statsOf('lancer', ['shield-disruption'])).toEqual(statsOf('lancer'));
  });

  it('starts the fight with the lower shield', () => {
    const fullShield = (modules: readonly string[]) => {
      const parsed = parsedOf('crewman', modules);
      const loadout = makeLoadout(parsed, library);
      const { id: attackId } = must(loadout.weapon.attacks[0], 'The Braton fires');
      const setting = { loadout, attackId, roller: EXPECTED_ROLLER };
      return must(setupOf(parsed, setting).foes[0], 'A fight has its enemy').fight.most.shield;
    };
    expect(fullShield(['shield-disruption'])).toBe(
      statsOf('crewman', ['shield-disruption']).shield.value,
    );
    expect(fullShield(['shield-disruption'])).toBeLessThan(fullShield([]));
  });
});
