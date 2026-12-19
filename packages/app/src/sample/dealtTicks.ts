import type { Step } from '@abacus/engine';

import { formatStat } from '@/format/numbers';
import type { Range } from '@/graphs/time';

import { statusColor } from './bars';
import { type Dealt, type Line, sum } from './dealtIn';

/** The share of the window a status had stacks in. */
// shortcut: in expected value a stack is a share, so this counts any share as up; the runs' uptime is the engine's own.
const uptimeIn = (steps: readonly Step[], { from, until }: Range, lasted: number) => {
  const up = steps.map(({ t, value }, index) =>
    value > 0 ? Math.max(0, Math.min(steps[index + 1]?.t ?? lasted, until) - Math.max(t, from)) : 0,
  );
  return until > from ? sum(up) / (until - from) : 0;
};

/** Each status's ticks, each tick a line under them. */
export const tickLines = ({ fight, library, range, ticks }: Dealt): readonly Line[] =>
  [...new Set(ticks.map(({ status }) => status))].map((status) => {
    const own = ticks.filter((tick) => tick.status === status);
    const steps = fight.timeline.statuses.find((each) => each.status === status)?.steps ?? [];
    const children = own.map((tick, index) => ({
      id: `${status}-${String(index)}`,
      label: `At ${formatStat(tick.t)} s`,
      amount: tick.share * tick.damage * (tick.kept ?? 1),
      hits: tick.share,
      most: tick.damage * (tick.kept ?? 1),
    }));
    return {
      id: `ticks:${status}`,
      label: `${library.statuses.get(status)?.name ?? status} ticks`,
      color: statusColor(status),
      amount: sum(children.map(({ amount }) => amount)),
      hits: sum(own.map(({ share }) => share)),
      most: Math.max(0, ...children.map(({ most }) => most)),
      uptime: uptimeIn(steps, range, fight.lasted),
      children,
    };
  });
