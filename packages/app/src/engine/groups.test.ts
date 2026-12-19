import { expect, it } from 'vitest';

import type { Scenario } from '@abacus/data/schema/scenario';

import { GROUP } from '@/testing/group';
import { library } from '@/testing/library';
import { lancerFight } from '@/testing/results';

import { simulateNow } from './evaluateNow';
import { healthOfKind } from './groups';

const fought = (scenario: Scenario) => simulateNow(scenario, library).timeline.group?.enemies ?? [];

it('gives each kind the effective health it has in the group’s fight (ABA-594)', () => {
  const scenario = { ...lancerFight, group: GROUP, duration: 1 };
  const enemies = fought(scenario);
  expect(enemies).toHaveLength(GROUP.count);
  for (const { id, effectiveHealth } of enemies) {
    expect(healthOfKind(scenario, id, library)).toBeCloseTo(effectiveHealth ?? 0, 6);
  }
});

it('counts the modifiers in, as the fight does for an enemy it hit', () => {
  const modifiers = [{ moduleId: 'bold-venture' }];
  const scenario = { ...lancerFight, group: GROUP, duration: 1 };
  const modified = { ...scenario, enemy: { ...scenario.enemy, modifiers } };
  const first = fought(modified).find(({ targetedAt }) => targetedAt === 0);
  expect(first?.id).toBe('heavy-gunner-eximus');
  const health = healthOfKind(modified, 'heavy-gunner-eximus', library) ?? 0;
  expect(health).toBeCloseTo(first?.effectiveHealth ?? 0, 6);
  expect(healthOfKind(scenario, 'heavy-gunner-eximus', library)).toBeCloseTo(health * 1.15, 6);
});
