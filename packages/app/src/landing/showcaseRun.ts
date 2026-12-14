import { must } from '@abacus/data/assert';
import type { SimulationResult, Spread } from '@abacus/engine';

import { whereOf } from '@/sample/shot';
import { type Shot, shotsOf } from '@/sample/shots';

/**
 * What the landing page shows of the showcase's fight, worked out ahead of time and kept in
 * `showcaseRun.json`, so a visit fights nothing (ABA-398).
 */
export type ShowcaseRun = {
  /** How its runs came out: the histogram and its picks. */
  readonly spread: Spread;
  /** The median run's shot the page opens, and where in the run it was. */
  readonly shot: Shot;
  readonly where: string;
};

/** The first shot of a run with a crit on the head, else its first. */
const shotOf = (fight: SimulationResult) => {
  const shots = shotsOf(fight.trace);
  const shot = shots.find(({ hits }) =>
    hits.some(({ critTier = 0, part }) => critTier > 0 && part?.id === 'head'),
  );
  return must(shot ?? shots[0], 'The showcase’s median run fires a shot');
};

/** From the showcase's runs, and their median run fought again in full. */
export const showcaseRunOf = (runs: SimulationResult, median: SimulationResult): ShowcaseRun => {
  const shot = shotOf(median);
  return {
    spread: must(runs.spread, 'The showcase is fought in Monte Carlo'),
    shot,
    where: whereOf(median, shot),
  };
};
