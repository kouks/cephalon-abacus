import type { Library } from '@abacus/data/load/library';
import type { SimulationResult, Step } from '@abacus/engine';

import { formatStat } from '@/format/numbers';
import type { Range } from '@/graphs/time';

import { statusColor } from './bars';
import { statusesOf } from './enemyLanes';
import { upIn } from './lanes';

const EPSILON = 1e-9;

const counted = (count: number, one: string) =>
  `${formatStat(count)} ${count === 1 ? one : `${one}s`}`;

type Life = SimulationResult['timeline']['stacks'][number];

/** Where procs landed in the range: each moment, and how many (shares of one in expected value). */
const procsIn = (lives: readonly Life[], { from, until }: Range) => {
  const moments: { t: number; count: number }[] = [];
  for (const { t, amount } of lives) {
    if (t < from - EPSILON || t >= until - EPSILON) continue;
    const last = moments.at(-1);
    if (last !== undefined && Math.abs(last.t - t) < EPSILON) last.count += amount;
    else moments.push({ t, count: amount });
  }
  return moments;
};

/** The most stacks a status takes, or, where it takes any number, the most the run saw. */
const mostOf = (status: string, steps: readonly Step[], library: Library) => {
  const stacking = library.statuses.get(status)?.stacking;
  return stacking?.kind === 'capped'
    ? stacking.most
    : Math.max(1, ...steps.map(({ value }) => value));
};

type Showing = { readonly window?: Range | undefined; readonly pinned?: number | undefined };

/** Each status on the enemy, on a group's target or on the one pinned: its stacks as steps, a mark where a proc lands, and its procs and average stacks in the range. */
export const debuffLanesOf = (
  fight: SimulationResult,
  library: Library,
  { window, pinned }: Showing = {},
) => {
  const range = window ?? { from: 0, until: fight.lasted };
  const { statuses, stacks } = statusesOf(fight, pinned);
  return statuses.map(({ status, steps }) => {
    const procs = procsIn(
      stacks.filter((life) => life.status === status),
      range,
    );
    const up = upIn(steps, range, fight.lasted);
    const count = procs.reduce((sum, each) => sum + each.count, 0);
    const average = up.time > 0 ? up.stacks / up.time : 0;
    return {
      key: status,
      label: library.statuses.get(status)?.name ?? status,
      detail: `${counted(count, 'proc')} · average ${formatStat(average)}`,
      color: statusColor(status),
      most: mostOf(status, steps, library),
      steps,
      procs,
    };
  });
};
