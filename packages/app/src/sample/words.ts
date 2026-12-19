import type { SimulationResult } from '@abacus/engine';

import { formatSeconds } from '@/format/numbers';
import { deathsIn } from '@/results/deaths';

import { reloadsOf } from './windows';

const counted = (count: number, one: string, many: string) =>
  `${String(count)} ${count === 1 ? one : many}`;

/** "killed in 8.42 s" or "lived through 20 s", and of a group "cleared 18 in 41.3 s" or "killed 16 of 18 in 45 s". */
const endOf = ({ timeToKill, lasted, timeline: { group } }: SimulationResult) => {
  const time = formatSeconds(timeToKill ?? lasted);
  if (group === undefined) {
    return timeToKill === undefined ? `lived through ${time}` : `killed in ${time}`;
  }
  const size = String(group.enemies.length);
  if (timeToKill !== undefined) return `cleared ${size} in ${time}`;
  return `killed ${String(deathsIn(group))} of ${size} in ${time}`;
};

/** The run in a line: which pick it is, how it ended, and its reloads, a cast in place of one too. */
export const runSummaryOf = (fight: SimulationResult, pick?: string) => {
  const words = [endOf(fight), counted(reloadsOf(fight).length, 'reload', 'reloads')];
  return (pick === undefined ? words : [pick, ...words]).join(' · ');
};
