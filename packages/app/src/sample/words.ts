import type { SimulationResult } from '@abacus/engine';

import { formatDamage, formatSeconds, formatStat } from '@/format/numbers';
import type { Range } from '@/graphs/time';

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

/** What the run dealt in a range, direct and DoT, from the steps that start in it. */
const dealtIn = ({ series }: SimulationResult, { from, until }: Range) =>
  series.direct.reduce((sum, direct, index) => {
    const t = index * series.step;
    const isIn = t >= from - 1e-9 && t < until - 1e-9;
    return isIn ? sum + direct + (series.dot[index] ?? 0) : sum;
  }, 0);

/** A range in words: "2 to 4.6 s: 412,345 damage, 158,594 DPS". */
export const rangeWordsOf = (fight: SimulationResult, range: Range) => {
  const damage = dealtIn(fight, range);
  const seconds = range.until - range.from;
  const dps = seconds > 0 ? damage / seconds : 0;
  return `${formatStat(range.from)} to ${formatStat(range.until)} s: ${formatDamage(damage)} damage, ${formatDamage(dps)} DPS`;
};
