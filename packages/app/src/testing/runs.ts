import { simulateNow } from '@/engine/evaluateNow';

import { felarxFight } from './fight';
import { library } from './library';

/** The Felarx fight over 200 Monte Carlo runs, worked out once for every story that draws it. */
export const felarxRuns = simulateNow({ ...felarxFight, runs: 200 }, library);

/** Each of those runs' time to kill, of the runs that killed. */
export const felarxTimes: readonly number[] = (felarxRuns.spread?.each ?? []).flatMap(
  ({ timeToKill }) => (timeToKill === undefined ? [] : [timeToKill]),
);

/** The same fight in expected value: one fight, its sums as likely as each. */
export const felarxExpected = simulateNow({ ...felarxFight, mode: 'expected' }, library);

/** Felarx at Clem, who outlives every one of 20 short runs. */
export const clemRuns = simulateNow(
  {
    ...felarxFight,
    enemy: { id: 'clem', level: 9999, steelPath: true, modifiers: [] },
    duration: 5,
    runs: 20,
  },
  library,
);
