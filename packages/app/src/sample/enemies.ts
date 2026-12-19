import type { Library } from '@abacus/data/load/library';
import type { GroupEnemy, GroupTimeline, SimulationResult } from '@abacus/engine';

import { capitalised } from '@/format/attackWords';
import { formatSeconds, formatShort, formatStat } from '@/format/numbers';
import type { ShareTableProps } from '@/graphs/ShareTable/ShareTable';
import { damageCell, secondsCell, type TableColumn, type TableRow, textCell } from '@/graphs/table';
import type { GroupMapProps } from '@/target/GroupMap/GroupMap';

import { inOrder } from './dealtGroup';
import { sum } from './dealtIn';
import { blowOf } from './eventTargets';
import { type Foe, foesOf } from './foes';
import { deadOf, targetLaneOf } from './kills';
import { REACHED } from './reached';

/** No value: an enemy that lived, or was never the target. Last, where a column sorts by it. */
const NONE = { text: '—', sortBy: Infinity };

const COLUMNS: readonly TableColumn[] = [
  { id: 'order', label: '#', isNumeric: true },
  { id: 'enemy', label: 'Enemy', isRowHeader: true },
  { id: 'distance', label: 'Distance', isNumeric: true },
  { id: 'targetedAt', label: 'Targeted at', isNumeric: true },
  { id: 'diedAt', label: 'Died at', isNumeric: true },
  { id: 'timeToKill', label: 'Time to kill', isNumeric: true },
  { id: 'bar', label: 'Target and splash' },
  { id: 'asTarget', label: 'As the target', isNumeric: true },
  { id: 'splash', label: 'Splash', isNumeric: true },
  { id: 'killedBy', label: 'Killed by' },
];

const timeCell = (t: number | undefined) => (t === undefined ? NONE : secondsCell(t));

const takenCell = (amount: number) => (amount === 0 ? { ...NONE, sortBy: 0 } : damageCell(amount));

/** What it took while it was the target and while another was, as shares of all it took. */
const barOf = ({ taken }: GroupEnemy) => {
  const all = taken.asTarget + taken.splash;
  return REACHED.map((each) => ({ ...each, value: taken[each.id] / all })).filter(
    ({ value }) => value > 0,
  );
};

type Ended = { readonly enemy: GroupEnemy; readonly foe: Foe; readonly order: number | undefined };

const rowOf = ({ enemy, foe, order }: Ended, library: Library): TableRow => {
  const { taken, diedAt, targetedAt, timeToKill } = enemy;
  const { role, isHollow } = foe;
  const bar = barOf(enemy);
  return {
    id: String(foe.index),
    cells: {
      order: order === undefined ? NONE : { text: String(order), sortBy: order },
      enemy: { ...textCell(foe.name), foe: { role, isHollow } },
      distance: { text: `${formatStat(foe.distance)} m`, sortBy: foe.distance },
      targetedAt: timeCell(isHollow ? undefined : targetedAt),
      diedAt: timeCell(diedAt),
      timeToKill: timeCell(isHollow ? undefined : timeToKill),
      bar: { text: '', sortBy: taken.asTarget / (taken.asTarget + taken.splash || 1), bar },
      asTarget: takenCell(taken.asTarget),
      splash: takenCell(taken.splash),
      killedBy: diedAt === undefined ? NONE : textCell(capitalised(blowOf(enemy, library))),
    },
  };
};

/** Everyone in the order they died, then those that lived. */
const endedOf = (group: GroupTimeline, library: Library): readonly Ended[] => [
  ...deadOf(group, library).map((dead, index) => ({ ...dead, order: index + 1 })),
  ...foesOf(group, library).flatMap((foe) => {
    const enemy = group.enemies[foe.index];
    return enemy === undefined || enemy.diedAt !== undefined
      ? []
      : [{ enemy, foe, order: undefined }];
  }),
];

const of = (some: number, all: number) => `${String(some)} of ${String(all)}`;

/** What some enemies come to: how many died, how many were ever the target, and what they took. */
const talliedOf = (some: readonly Ended[]) => ({
  killed: of(some.filter(({ order }) => order !== undefined).length, some.length),
  targeted: String(some.filter(({ foe }) => !foe.isHollow).length),
  asTarget: formatShort(sum(some.map(({ enemy }) => enemy.taken.asTarget))),
  splash: formatShort(sum(some.map(({ enemy }) => enemy.taken.splash))),
});

/** An enemy's layers from full: what killing it takes off them. */
const healthOf = ({ layers }: GroupEnemy) =>
  sum(Object.values(layers).map((steps) => steps[0]?.value ?? 0));

/** Each kind all told, Eximus first, then the heavy, and the group under them. */
const kindsOf = (
  { kinds }: GroupTimeline,
  ended: readonly Ended[],
  library: Library,
): ShareTableProps => {
  const rows = [...Map.groupBy(ended, ({ enemy }) => enemy.id)].flatMap(([id, own]) => {
    const [first] = own;
    if (first === undefined) return [];
    const time = kinds.find((kind) => kind.id === id)?.timeToKill;
    const { killed, targeted, asTarget, splash } = talliedOf(own);
    return [
      {
        ...{ id, role: first.foe.role, name: library.enemies.get(id)?.name ?? id },
        values: [
          ...[killed, targeted, time === undefined ? NONE.text : formatSeconds(time)],
          ...[formatShort(healthOf(first.enemy)), asTarget, splash],
        ],
      },
    ];
  });
  const all = talliedOf(ended);
  return {
    label: 'By kind',
    columns: [
      ...['Kind', 'Killed', 'Targeted', 'Time to kill'],
      ...['Health each', 'As the target', 'Splash'],
    ],
    rows: rows.toSorted(inOrder).map(({ name, ...row }) => ({ ...row, label: name })),
    total: [all.killed, all.targeted, '', '', all.asTarget, all.splash],
  };
};

/** The group as the run left it: where each stood and how it ended, its kinds, and every enemy (ABA-601). */
export const enemiesOf = (fight: SimulationResult, library: Library) => {
  const { group } = fight.timeline;
  if (group === undefined) return undefined;
  const ended = endedOf(group, library);
  const run: Pick<NonNullable<GroupMapProps['run']>, 'enemies'> = {
    enemies: ended
      .toSorted((one, other) => one.foe.index - other.foe.index)
      .map(({ foe: { isHollow }, order }) => ({ isHollow, ...(order !== undefined && { order }) })),
  };
  return {
    /** Which run it is of: a pick is for one run. */
    of: group,
    layout: {
      enemies: group.enemies.map(({ id, role, place }) => ({ id, role, ...place })),
      first: group.target[0]?.value ?? 0,
    },
    run,
    kinds: kindsOf(group, ended, library),
    columns: COLUMNS,
    rows: ended.map((each) => rowOf(each, library)),
    words: targetLaneOf(fight, library)?.summary ?? '',
  };
};
