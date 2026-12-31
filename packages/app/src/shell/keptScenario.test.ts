import { expect, it } from 'vitest';

import { library } from '@/testing/library';
import { scenarioOf as testScenarioOf } from '@/testing/scenario';

import { DEFAULT_BUILDS } from './builds';
import { keptScenarioOf } from './keptScenario';
import { scenarioOf } from './sharedWrites';

const { shared } = DEFAULT_BUILDS;
const felarx = { build: testScenarioOf({ weaponId: 'felarx' }).build };
const gram = { build: testScenarioOf({ weaponId: 'gram-prime' }).build };

it('gives the same scenario while the build, the settings and the library are', () => {
  const scenario = keptScenarioOf(shared, felarx, library);
  expect(keptScenarioOf(shared, { ...felarx }, library)).toBe(scenario);
  expect(keptScenarioOf({ ...shared }, felarx, library)).not.toBe(scenario);
  expect(keptScenarioOf(shared, felarx, { ...library })).not.toBe(scenario);
  expect(keptScenarioOf(shared, felarx, undefined)).not.toBe(scenario);
  expect(scenario).toEqual({ ...shared, build: felarx.build });
});

it('gives another once its headshots change (ABA-661)', () => {
  const scenario = keptScenarioOf(shared, gram, library);
  expect(scenario).toEqual(scenarioOf(shared, gram, library));
  expect(scenario.aim.head).toBe(0.15);
  expect(keptScenarioOf(shared, { ...gram, headshots: 0.6 }, library).aim.head).toBe(0.6);
});
