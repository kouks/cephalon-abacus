import type { SimulationResult } from '@abacus/engine';

import { formatSeconds } from '@/format/numbers';

import { reloadsOf } from './windows';

const counted = (count: number, one: string, many: string) =>
  `${String(count)} ${count === 1 ? one : many}`;

/** The run in a line: which pick it is, how it ended, and its reloads, a cast in place of one too. */
export const runSummaryOf = (fight: SimulationResult, pick?: string) => {
  const end =
    fight.timeToKill === undefined
      ? `lived through ${formatSeconds(fight.lasted)}`
      : `killed in ${formatSeconds(fight.timeToKill)}`;
  const words = [end, counted(reloadsOf(fight).length, 'reload', 'reloads')];
  return (pick === undefined ? words : [pick, ...words]).join(' · ');
};
