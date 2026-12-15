import { simulateNow } from '@/engine/evaluateNow';

import { library } from './library';
import { scenarioOf } from './scenario';

/**
 * A Braton made Corrosive, with Primed Bane of Orokin and Primary Debilitate, at a level 100
 * Corrupted Heavy Gunner with 10 Corrosive stacks, in expected value: its Corrosive procs put Toxin
 * or Electricity on a 0-damage extra hit, whose ticks count faction again (T-110).
 */
export const debilitateExpected = simulateNow(
  {
    ...scenarioOf({
      weaponId: 'braton',
      modules: [
        { moduleId: 'malignant-force' },
        { moduleId: 'high-voltage' },
        { moduleId: 'primed-bane-of-orokin' },
        { moduleId: 'primary-debilitate' },
      ],
    }),
    enemy: {
      id: 'corrupted-heavy-gunner',
      level: 100,
      steelPath: false,
      modifiers: [],
      statuses: { corrosion: 10 },
    },
    distance: 3,
    duration: 2,
    run: 0,
  },
  library,
);

/**
 * A Braton with Primed Bane of Grineer and Xata's Whisper at 145% strength, at a level 100 Heavy
 * Gunner, in expected value: each hit makes a Void extra hit of its share of the hit (ABA-418).
 */
export const xataExpected = simulateNow(
  {
    ...scenarioOf({
      weaponId: 'braton',
      modules: [{ moduleId: 'primed-bane-of-grineer' }, { moduleId: 'xatas-whisper' }],
      abilityStrength: 1.45,
    }),
    enemy: { id: 'heavy-gunner', level: 100, steelPath: false, modifiers: [] },
    duration: 2,
    run: 0,
  },
  library,
);

/** A Kohm's first shots, as its spool fires them: one pellet, then two, then three (T-89). */
export const kohmRun = simulateNow(
  {
    ...scenarioOf({ weaponId: 'kohm' }),
    enemy: { id: 'heavy-gunner', level: 90, steelPath: false, modifiers: [] },
    duration: 3,
    mode: 'montecarlo',
    runs: 1,
  },
  library,
);
