import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Builds } from './builds';
import { type Fought, scenarioOf } from './sharedWrites';

type Made = {
  readonly library: Library | undefined;
  readonly headshots: number | undefined;
  readonly scenario: Scenario;
};

const scenarios = new WeakMap<Builds['shared'], WeakMap<Scenario['build'], Made>>();

/**
 * A build's scenario (`scenarioOf`), the same object while what it is made of is, as the engine's
 * answers are matched to the scenario they answer. The build screen and Compare share it, so a fight
 * kept from a build's own tab is found on both.
 */
export const keptScenarioOf = (
  settings: Builds['shared'],
  { build, headshots }: Fought,
  library: Library | undefined,
): Scenario => {
  const byBuild = scenarios.get(settings) ?? new WeakMap<Scenario['build'], Made>();
  scenarios.set(settings, byBuild);
  const made = byBuild.get(build);
  if (made !== undefined && made.library === library && made.headshots === headshots)
    return made.scenario;
  const scenario = scenarioOf(settings, { build, headshots }, library);
  byBuild.set(build, { library, headshots, scenario });
  return scenario;
};
