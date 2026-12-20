import type { Scenario } from '@abacus/data/schema/scenario';

import { evaluateNow, simulateNow } from '@/engine/evaluateNow';

import { library } from './library';
import { scenarioOf } from './scenario';

/** Felarx in its Incarnon form at a level 90 Heavy Gunner: it swaps to its form, earns Galvanized stacks, reloads, and kills. */
export const felarxFight: Scenario = {
  ...scenarioOf({
    weaponId: 'felarx',
    incarnonForm: true,
    modules: [
      { moduleId: 'primed-point-blank' },
      { moduleId: 'galvanized-hell' },
      { moduleId: 'galvanized-savvy' },
    ],
    conditionals: { all: 'off', overrides: [] },
  }),
  enemy: { id: 'heavy-gunner', level: 90, steelPath: false, modifiers: [] },
  aim: { head: 0.6, body: 0.4, missBy: 0 },
  duration: 30,
  killRate: 0.5,
  mode: 'montecarlo',
  runs: 1,
};

/** The engine's result and fight for a scenario, the fight's first run as the sample. */
export const fightOf = (scenario: Scenario) => ({
  result: evaluateNow(scenario, library),
  fight: simulateNow(scenario, library),
});

/** The Felarx fight, worked out once for every story that draws it. */
export const felarx = fightOf(felarxFight);

/** The Felarx fight reloading by casting Resupply, and casting an ability every 4 s besides (ABA-390). */
export const resupplyFight: Scenario = {
  ...felarxFight,
  build: {
    ...felarxFight.build,
    modules: [...felarxFight.build.modules, { moduleId: 'resupply', element: 'viral' }],
    reloadByCast: true,
  },
  castRate: 0.25,
  // A seed whose magazine runs out before the Incarnon form, so a Resupply cast loads the second.
  seed: 4,
};

/** A Lato with Exact Penance and a kill every 2 s, half of which fill its magazine (ABA-559). */
export const penanceFight: Scenario = (() => {
  const lato = scenarioOf({ weaponId: 'lato' });
  return {
    ...lato,
    build: { ...lato.build, evolutions: ['lato-exact-penance'] },
    killRate: 0.5,
    duration: 20,
    mode: 'montecarlo',
    runs: 1,
  };
})();

/** Gram Prime, drawn for 5 s at the neutral dummy: its swings, and the hits of each (ABA-384). */
export const gram = fightOf({
  ...scenarioOf({ weaponId: 'gram-prime' }),
  duration: 5,
  mode: 'montecarlo',
  runs: 1,
});

/** Gram Prime with Discipline's Merit, a heavy attack on every Tennokai opportunity, for 10 s (ABA-430). */
export const tennokai = fightOf({
  ...scenarioOf({
    weaponId: 'gram-prime',
    modules: [{ moduleId: 'disciplines-merit' }],
    heavyOnOpportunity: true,
  }),
  duration: 10,
  mode: 'montecarlo',
  runs: 1,
});
