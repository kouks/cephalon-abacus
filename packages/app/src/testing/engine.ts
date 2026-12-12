import { scenarioSchema } from '@abacus/data/schema/scenario';

import { catalogOf } from '@/engine/catalog';
import type { Engine } from '@/engine/connectEngine';
import { evaluateNow, simulateNow } from '@/engine/evaluateNow';
import { gainsOf } from '@/engine/handleRequest';

import { library } from './library';

/** The engine on the main thread, for stories and tests of a screen: the real library, no Worker. */
export const engineNow: Engine = {
  catalog: () => Promise.resolve(catalogOf(library)),
  library: () => Promise.resolve(library),
  evaluate: (scenario) =>
    Promise.resolve({
      status: 'evaluated',
      result: evaluateNow(scenarioSchema.parse(scenario), library),
    }),
  gains: (scenario) => Promise.resolve(gainsOf(scenario, library)),
  simulate: (scenario, onProgress) =>
    Promise.resolve({
      status: 'simulated',
      result: simulateNow(scenarioSchema.parse(scenario), library, onProgress),
    }),
  sampleRun: (scenario) =>
    Promise.resolve({
      status: 'simulated',
      result: simulateNow(scenarioSchema.parse(scenario), library),
    }),
  keptFight: () => undefined,
};
