import type { Library } from '@abacus/data/load/library';
import { scenarioSchema } from '@abacus/data/schema/scenario';

import { catalogOf } from '@/engine/catalog';
import type { Engine } from '@/engine/connectEngine';
import { evaluateNow, simulateNow } from '@/engine/evaluateNow';
import { gainsOf } from '@/engine/handleRequest';
import { libraryFiles } from '@/engine/libraryFiles';
import { userLibraryOf } from '@/engine/userLibrary';

import { library as builtIn } from './library';

/**
 * The engine on the main thread, for stories and tests of a screen: the real library, no Worker.
 * Each has its own user's items (ABA-351), which `userFiles` loads as the Worker does.
 */
export const makeEngineNow = (): Engine => {
  let library: Library = builtIn;
  const listeners = new Set<(library: Library) => void>();
  return {
    catalog: () => Promise.resolve(catalogOf(library)),
    library: () => Promise.resolve(library),
    keptLibrary: () => library,
    onLibrary: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    userFiles: (files) => {
      const reply = userLibraryOf(libraryFiles, files);
      if (reply.status === 'loaded') library = reply.library;
      if (reply.status === 'loaded') for (const listener of listeners) listener(reply.library);
      return Promise.resolve(reply);
    },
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
};

/** One for the tests and stories that load no user's items. */
export const engineNow: Engine = makeEngineNow();
