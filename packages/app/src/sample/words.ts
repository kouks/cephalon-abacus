import type { SimulationResult } from '@abacus/engine';

import { formatSeconds } from '@/format/numbers';

const counted = (count: number, one: string, many: string) =>
  `${String(count)} ${count === 1 ? one : many}`;

/** The run in a line: which pick it is, how it ended, and its reloads. */
export const runSummaryOf = (fight: SimulationResult, pick?: string) => {
  const end =
    fight.timeToKill === undefined
      ? `lived through ${formatSeconds(fight.lasted)}`
      : `killed in ${formatSeconds(fight.timeToKill)}`;
  const reloads = fight.timeline.events.filter(({ kind }) => kind === 'reload').length;
  const words = [end, counted(reloads, 'reload', 'reloads')];
  return (pick === undefined ? words : [pick, ...words]).join(' · ');
};
