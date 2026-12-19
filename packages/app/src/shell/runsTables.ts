import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Spread, Summary } from '@abacus/engine';

import { formatShare, formatStat } from '@/format/numbers';
import type { Share } from '@/graphs/series';
import type { ShareTableProps } from '@/graphs/ShareTable/ShareTable';
import { damageCell, secondsCell } from '@/graphs/table';
import { killLabel } from '@/results/killTime';

import { groupTablesOf } from './groupTables';
import { runName } from './runPicks';
import { critSharesOf, sourceSharesOf } from './runsSummary';

type ShareRow = ShareTableProps['rows'][number];

/**
 * The run picked beside all runs, by its name, and its sums once it is fought again in full: absent
 * in expected value, which has one fight.
 */
type Run = { readonly name: string; readonly summary?: Summary } | undefined;

/** A value of the run picked, or a dash while it is fought again. */
const WAITING = '\u2014';

const runShareOf = (run: readonly Share[] | undefined, id: string) =>
  run === undefined ? WAITING : formatShare(run.find((each) => each.id === id)?.value ?? 0);

/** All runs' shares, and the run's beside them; a status's name carries its mark, so no swatch. */
const shareRowsOf = (
  all: readonly Share[],
  run: Run,
  sharesOf: (summary: Summary) => readonly Share[],
): readonly ShareRow[] => {
  const inRun = run?.summary && sharesOf(run.summary);
  return all.map(({ id, label, value, color, isHatched }) => ({
    id,
    label,
    ...(isHatched === true ? {} : { color }),
    values: [formatShare(value), ...(run === undefined ? [] : [runShareOf(inRun, id)])],
  }));
};

const columnsOf = (first: string, run: Run) =>
  run === undefined ? [first, 'Share'] : [first, 'All runs', run.name];

type Up = Summary['uptime'][number];

const upId = (up: Up) => (up.kind === 'status' ? `status:${up.status}` : `switch:${up.key}`);

const upLabel = (up: Up, library: Library) =>
  up.kind === 'status' ? (library.statuses.get(up.status)?.name ?? up.status) : up.source.name;

/** The run's share of the fight a status or switch was up, or a dash while it is fought again. */
const runUpOf = (run: NonNullable<Run>, up: Up) => {
  if (run.summary === undefined) return WAITING;
  return formatShare(run.summary.uptime.find((each) => upId(each) === upId(up))?.share ?? 0);
};

/** Each status and switch: its share of the fight up, its stacks while up, and the run's share. */
const uptimeOf = ({ uptime }: Summary, library: Library, run: Run): ShareTableProps => ({
  label: 'Uptime',
  hasRun: run !== undefined,
  columns: [
    'Buff or status',
    run === undefined ? 'Uptime' : 'All runs',
    'Avg stacks',
    ...(run === undefined ? [] : [run.name]),
  ],
  rows: uptime.map((up) => ({
    id: upId(up),
    label: upLabel(up, library),
    values: [
      formatShare(up.share),
      formatStat(up.stacks),
      ...(run === undefined ? [] : [runUpOf(run, up)]),
    ],
  })),
});

type On = { readonly scenario: Scenario; readonly library: Library };

const sourcesOf = (all: Summary, library: Library, run: Run): ShareTableProps => {
  const sources = sourceSharesOf(all, library);
  return {
    label: 'Damage by source',
    columns: columnsOf('Source', run),
    rows: shareRowsOf(sources, run, (summary) => sourceSharesOf(summary, library)),
    hasRun: run !== undefined,
    bar: sources,
  };
};

/**
 * Damage by source, hits by crit tier and uptime, over all runs and in the run picked; for a battle
 * group what the target and the others took, and each kind's kills, in place of the last two.
 */
export const tablesOf = (all: Summary, run: Run, on: On): readonly ShareTableProps[] => {
  const { library } = on;
  const sources = sourcesOf(all, library, run);
  if (all.group !== undefined) {
    const group = run?.summary?.group;
    return [
      sources,
      ...groupTablesOf(all.group, run && { name: run.name, ...(group && { group }) }, on),
    ];
  }
  const crits = critSharesOf(all);
  return [
    sources,
    {
      label: 'Hits by crit tier',
      columns: columnsOf('Tier', run),
      rows: shareRowsOf(crits, run, critSharesOf),
      hasRun: run !== undefined,
      bar: crits,
    },
    uptimeOf(all, library, run),
  ];
};

/** Every run as a row: its DPS, damage and time to kill, or a group's dead and time to clear. */
export const runsTableOf = ({ each }: Spread, size?: number) => ({
  label: 'Runs',
  columns: [
    { id: 'run', label: 'Run', isRowHeader: true },
    { id: 'dps', label: 'DPS', isNumeric: true },
    { id: 'damage', label: 'Damage', isNumeric: true },
    ...(size === undefined ? [] : [{ id: 'died', label: 'Killed', isNumeric: true }]),
    { id: 'kill', label: killLabel(size !== undefined), isNumeric: true },
  ],
  rows: each.map(({ damage, lasted, timeToKill, died = 0 }, run) => ({
    id: String(run),
    cells: {
      run: { text: runName(run), sortBy: run },
      dps: damageCell(damage / lasted),
      damage: damageCell(damage),
      died: { text: `${String(died)} of ${String(size)}`, sortBy: died },
      kill:
        timeToKill === undefined
          ? { text: size === undefined ? 'Lived' : 'Not cleared', sortBy: Number.POSITIVE_INFINITY }
          : secondsCell(timeToKill),
    },
  })),
});
