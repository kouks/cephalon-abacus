import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import { evaluate, type Result } from '@abacus/engine';

/**
 * A scenario evaluated on the main thread, for stories and tests that need real numbers: the app
 * itself sends every scenario to the Worker.
 */
export const evaluateNow = (scenario: Scenario, library: Library): Result =>
  evaluate(scenario, library);
