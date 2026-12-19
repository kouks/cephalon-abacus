import type { SimulationResult } from '@abacus/engine';

import { formatShare, formatStat } from '@/format/numbers';

import type { Metric } from './metric';

/** A battle group is cleared, as one enemy is killed (ABA-577). */
export const killLabel = (isGroup: boolean) => (isGroup ? 'Time to clear' : 'Time to kill');

const spreadIn = ({ spread }: SimulationResult, { p10, p90 }: { p10?: number; p90?: number }) =>
  spread !== undefined && p10 !== undefined && p90 !== undefined
    ? { spread: { p10, p90, runs: spread.runs } }
    : {};

/** "Not cleared in 20 s", and over many runs "None cleared in 20 s" or "35% cleared". */
const notClearedNote = ({ spread, lasted }: SimulationResult) => {
  if (spread !== undefined && spread.killed > 0) return `${formatShare(spread.killed)} cleared`;
  return `${spread === undefined ? 'Not' : 'None'} cleared in ${formatStat(lasted)} s`;
};

/** An enemy that lived, or how many of a group died: in Monte Carlo the median run's. */
const livedThrough = (fight: SimulationResult): Omit<Metric, 'label'> => {
  const { spread, lasted, timeline } = fight;
  if (timeline.group === undefined) {
    const lives = `Lives ${formatStat(lasted)} s`;
    const note = spread === undefined ? lives : `${formatShare(spread.killed)} kill`;
    return { unit: 'seconds', note };
  }
  const { enemies } = timeline.group;
  const dead = enemies.filter(({ diedAt }) => diedAt !== undefined).length;
  return {
    unit: 'killed',
    value: spread?.died?.median ?? dead,
    of: enemies.length,
    note: notClearedNote(fight),
    ...spreadIn(fight, spread?.died ?? {}),
  };
};

/**
 * How long until the enemy, or the last of a battle group, died; in Monte Carlo the median run's, the
 * middle 80% and the share of runs that did. Where it didn't, why, and how many of a group died.
 */
export const killTimeOf = (fight: SimulationResult): Metric => {
  const { spread, timeToKill, timeline } = fight;
  const isGroup = timeline.group !== undefined;
  const label = killLabel(isGroup);
  const value = spread === undefined ? timeToKill : spread.timeToKill.median;
  if (value === undefined) return { label, ...livedThrough(fight) };
  return {
    label,
    unit: 'seconds',
    value,
    ...(spread && { note: `${formatShare(spread.killed)} ${isGroup ? 'cleared' : 'kill'}` }),
    ...spreadIn(fight, spread?.timeToKill ?? {}),
  };
};
