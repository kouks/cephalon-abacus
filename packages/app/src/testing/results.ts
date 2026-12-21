import type { Scenario } from '@abacus/data/schema/scenario';

import { evaluateNow, simulateNow } from '@/engine/evaluateNow';

import { library } from './library';
import { scenarioOf } from './scenario';

/** Soma Prime at a level 60 Lancer: every run kills, and leaves out its spool-up. */
export const lancerFight: Scenario = {
  ...scenarioOf({ weaponId: 'soma-prime' }),
  enemy: { id: 'lancer', level: 60, steelPath: false, modifiers: [], statuses: { virus: 4 } },
  aim: { head: 0.6, body: 0.4, missBy: 0 },
};

/** An Acceltra with Primary Deadhead at the same Lancer: it reads the open rule of blasts near a head. */
export const nearHeadFight: Scenario = {
  ...lancerFight,
  build: {
    ...lancerFight.build,
    weaponId: 'acceltra',
    modules: [{ moduleId: 'primary-deadhead' }],
  },
};

/** The engine's result for a scenario, and its fight. */
export const resultsOf = (scenario: Scenario) => ({
  result: evaluateNow(scenario, library),
  fight: simulateNow(scenario, library),
});
