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

/** The same with Magnetize on the Lancer, which reads the open rule of a bullet from outside it. */
export const magnetizeFight: Scenario = {
  ...lancerFight,
  enemy: { ...lancerFight.enemy, modifiers: [{ moduleId: 'magnetize' }] },
};

/** The engine's result for a scenario, and its fight. */
export const resultsOf = (scenario: Scenario) => ({
  result: evaluateNow(scenario, library),
  fight: simulateNow(scenario, library),
});
