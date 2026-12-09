import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import {
  evaluate,
  type Progress,
  type Result,
  simulate,
  type SimulationResult,
} from '@abacus/engine';

/**
 * A scenario evaluated on the main thread, for stories and tests that need real numbers: the app
 * itself sends every scenario to the Worker.
 */
export const evaluateNow = (scenario: Scenario, library: Library): Result =>
  evaluate(scenario, library);

/** A fight over time on the main thread, for stories and tests, as `evaluateNow` is. */
export const simulateNow = (
  scenario: Scenario,
  library: Library,
  onProgress?: Progress,
): SimulationResult => simulate(scenario, library, { onProgress });
