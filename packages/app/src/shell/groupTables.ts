import type { Library } from '@abacus/data/load/library';
import { roleOf } from '@abacus/data/schema/enemy';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { GroupSummary } from '@abacus/engine';

import { formatSeconds, formatShare, formatStat } from '@/format/numbers';
import type { ShareTableProps } from '@/graphs/ShareTable/ShareTable';
import { REACHED } from '@/sample/reached';
import { inRosterOrder } from '@/target/group';

/** No value: a run still fought again, or a kind that never died as the target. */
const NONE = '—';

/** The run picked beside all runs, by its name, and its own sums once it is fought again in full. */
export type GroupRun = { readonly name: string; readonly group?: GroupSummary } | undefined;

type On = { readonly scenario: Scenario; readonly library: Library };

/** The target's share of what the layers lost, and the others'. */
const reachedShares = ({ taken }: GroupSummary) => {
  const all = taken.asTarget + taken.splash;
  return REACHED.map((each) => ({ ...each, value: all === 0 ? 0 : taken[each.id] / all }));
};

const reachedTable = (all: GroupSummary, run: GroupRun): ShareTableProps => {
  const inRun = run?.group && reachedShares(run.group);
  const shares = reachedShares(all);
  return {
    label: 'Target and splash',
    columns: run === undefined ? ['Reached', 'Share'] : ['Reached', 'All runs', run.name],
    hasRun: run !== undefined,
    rows: shares.map(({ id, label, color, value }, index) => {
      const own = inRun?.[index];
      return {
        ...{ id, label, color },
        values: [
          formatShare(value),
          ...(run === undefined ? [] : [own === undefined ? NONE : formatShare(own.value)]),
        ],
      };
    }),
    bar: shares,
  };
};

const timeIn = ({ kinds }: GroupSummary, id: string) => {
  const time = kinds.find((each) => each.id === id)?.timeToKill;
  return time === undefined ? NONE : formatSeconds(time);
};

/** Each kind: how many died, its median time to kill as the target, and the run's. */
const kindsTable = (all: GroupSummary, run: GroupRun, on: On): ShareTableProps => ({
  label: 'Kills by kind',
  columns: ['Kind', 'Killed', 'Time to kill', ...(run === undefined ? [] : [run.name])],
  hasRun: run !== undefined,
  rows: inRosterOrder(all.kinds, on.scenario).map(({ id, count, died }) => {
    const enemy = on.library.enemies.get(id);
    return {
      id,
      label: enemy?.name ?? id,
      ...(enemy && { role: roleOf(enemy) }),
      values: [
        `${formatStat(died)} of ${formatStat(count)}`,
        timeIn(all, id),
        ...(run === undefined ? [] : [run.group === undefined ? NONE : timeIn(run.group, id)]),
      ],
    };
  }),
});

/** What the target and the others took, and how each kind died, over all runs and in the run picked (ABA-598). */
export const groupTablesOf = (
  all: GroupSummary,
  run: GroupRun,
  on: On,
): readonly ShareTableProps[] => [reachedTable(all, run), kindsTable(all, run, on)];
