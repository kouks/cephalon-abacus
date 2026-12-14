import { expect, it, vi } from 'vitest';

import type { Scenario } from '@abacus/data/schema/scenario';

import { library, weaponOf } from '@/testing/library';
import { scenarioOf as testScenarioOf } from '@/testing/scenario';

import { type Builds, DEFAULT_BUILDS } from './builds';
import { scenarioOf, sharedWritesOf } from './sharedWrites';

const shared = { ...DEFAULT_BUILDS.shared, aim: { head: 0.5, body: 0.5, missBy: 2 } };
const buildOf = (weaponId: string, build: Partial<Scenario['build']> = {}) =>
  testScenarioOf({ weaponId, ...build }).build;

it('lands a melee build’s hits on the head 15% of the time, wherever the guns aim (ABA-383)', () => {
  expect(scenarioOf(shared, buildOf('gram-prime'), library).aim).toEqual({
    head: 0.15,
    body: 0.85,
  });
  expect(scenarioOf(shared, buildOf('soma-prime'), library).aim).toEqual(shared.aim);
});

it('swings the class’s own combos where nothing is in the stance slot', () => {
  const bare = scenarioOf(shared, buildOf('gram-prime'), library).build;
  expect(bare.stance).toEqual({ id: 'stanceless-heavy-blade', combo: 'neutral' });
  const named = buildOf('gram-prime', { stance: { id: 'cleaving-whirlwind', combo: 'block' } });
  expect(scenarioOf(shared, named, library).build.stance).toEqual(named.stance);
});

it('keeps the guns’ aim when a melee build’s target or conditionals change', () => {
  const state: Builds = { ...DEFAULT_BUILDS, shared };
  const setState = vi.fn<(next: Builds) => void>();
  const melee = scenarioOf(shared, buildOf('gram-prime'), library);
  const writes = sharedWritesOf(state, setState, weaponOf('gram-prime'));
  writes.handleTarget({ ...melee, distance: 30 });
  expect(setState.mock.lastCall?.[0].shared).toMatchObject({ aim: shared.aim, distance: 30 });
  writes.handleCombat({ ...melee, killRate: 2 });
  expect(setState.mock.lastCall?.[0].shared).toMatchObject({ aim: shared.aim, killRate: 2 });
});
