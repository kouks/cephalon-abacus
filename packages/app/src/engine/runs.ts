import type { Scenario } from '@abacus/data/schema/scenario';
import { runsOf } from '@abacus/engine';

/** How many runs a Monte Carlo fight takes, by the engine's rule: fewer against a battle group, unless it says. */
export const runsIn = (scenario: Scenario) => runsOf(scenario);
