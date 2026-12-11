import { simulateNow } from '@/engine/evaluateNow';

import { felarxFight } from './fight';
import { library } from './library';

/** The Felarx fight over 200 Monte Carlo runs, worked out once for every story that draws it. */
export const felarxRuns = simulateNow({ ...felarxFight, runs: 200 }, library);

/** The median of those runs, fought again in full, as the analysis draws it. */
export const felarxMedianRun = simulateNow(
  { ...felarxFight, runs: 200, run: felarxRuns.spread?.picks.median ?? 0 },
  library,
);

/** Each of those runs' time to kill, of the runs that killed. */
export const felarxTimes: readonly number[] = (felarxRuns.spread?.each ?? []).flatMap(
  ({ timeToKill }) => (timeToKill === undefined ? [] : [timeToKill]),
);

/** The DPS of those same runs, by the same index. */
export const felarxDps: readonly number[] = (felarxRuns.spread?.each ?? []).flatMap(
  ({ timeToKill, damage, lasted }) => (timeToKill === undefined ? [] : [damage / lasted]),
);

/** The same fight in expected value: one fight, its sums as likely as each, every hit and tick traced, as the app's sample run is. */
export const felarxExpected = simulateNow({ ...felarxFight, mode: 'expected', run: 0 }, library);

/** Felarx at Clem, who outlives every one of 20 short runs. */
export const clemFight = {
  ...felarxFight,
  enemy: { id: 'clem', level: 9999, steelPath: true, modifiers: [] },
  duration: 5,
  runs: 20,
};

export const clemRuns = simulateNow(clemFight, library);

/** The median of those runs, fought again in full. */
export const clemMedianRun = simulateNow(
  { ...clemFight, run: clemRuns.spread?.picks.median ?? 0 },
  library,
);

/** Each of those runs' DPS. */
export const clemDps: readonly number[] = (clemRuns.spread?.each ?? []).map(
  ({ damage, lasted }) => damage / lasted,
);
