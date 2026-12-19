import type { GroupTimeline, SimulationResult, Spread } from '@abacus/engine';

import { formatDamage, formatSeconds } from '@/format/numbers';
import { deathsIn } from '@/results/deaths';

type Each = Spread['each'][number];

/** The fight's end, as a group's words need it. */
export type GroupEnd = Pick<SimulationResult, 'spread' | 'timeToKill'> & {
  readonly timeline: Pick<SimulationResult['timeline'], 'group'>;
};

/** How many enemies a fight had, where it was against a battle group. */
export const sizeOf = ({ timeline }: Pick<GroupEnd, 'timeline'>) => timeline.group?.enemies.length;

/** "2", "1 or 2", "3 to 6": how many each of these runs left standing. */
const standingOf = (runs: readonly Each[], size: number) => {
  const left = runs.map(({ died = 0 }) => size - died);
  const least = Math.min(...left);
  const most = Math.max(...left);
  if (least === most) return String(least);
  return `${String(least)} ${most - least === 1 ? 'or' : 'to'} ${String(most)}`;
};

/**
 * How many runs cleared the group, and how many enemies the rest left: "19 cleared · 1 left 2
 * standing at 45 s", or how the one fight ended (ABA-598).
 */
export const clearedWords = (
  { spread, timeToKill }: GroupEnd,
  group: GroupTimeline,
  duration: number,
): string => {
  const size = group.enemies.length;
  const at = `standing at ${formatSeconds(duration)}`;
  if (spread === undefined) {
    return timeToKill === undefined
      ? `${String(size - deathsIn(group))} left ${at}`
      : `Cleared in ${formatSeconds(timeToKill)}`;
  }
  const short = spread.each.filter((run) => run.timeToKill === undefined);
  if (short.length === 0) return 'All cleared';
  const cleared = spread.runs - short.length;
  const left = `left ${standingOf(short, size)} ${at}`;
  return cleared === 0
    ? `None cleared · every run ${left}`
    : `${formatDamage(cleared)} cleared · ${formatDamage(short.length)} ${left}`;
};

/** The runs that didn't clear the group, by index, the one in their middle by its dead the one to pick. */
export const notClearedOf = ({ each }: Spread) => {
  const runs = each
    .flatMap(({ timeToKill, died = 0 }, run) => (timeToKill === undefined ? [{ run, died }] : []))
    .toSorted((one, other) => other.died - one.died)
    .map(({ run }) => run);
  return { runs, middle: runs[Math.floor((runs.length - 1) / 2)] };
};
