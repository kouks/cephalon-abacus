import type { Library } from '@abacus/data/load/library';
import type { DamageSource, SimulationResult, Spread, Summary } from '@abacus/engine';

import { formatDamage, formatSeconds, formatShare } from '@/format/numbers';
import { quantileWordsOf, type RunUnit, runValueWords } from '@/graphs/runs';
import type { Share } from '@/graphs/series';
import { tierOf } from '@/graphs/tiers';
import { theme } from '@/theme/Theme.css';

import { clearedWords, type GroupEnd } from './groupRuns';

type Fight = GroupEnd & Pick<SimulationResult, 'lasted' | 'direct' | 'dot'>;

const STATUS_COLORS: ReadonlyMap<string, string> = new Map(Object.entries(theme.color.status));

/** "200 runs", or the one fight in expected value. */
export const titleOf = ({ spread }: Pick<Fight, 'spread'>): string =>
  spread === undefined ? 'Expected fight' : `${formatDamage(spread.runs)} runs`;

/** How many runs killed, short: "None killed", "All killed", "70% killed". */
const killedOf = ({ killed }: Spread) => {
  if (killed === 0) return 'None killed';
  return killed === 1 ? 'All killed' : `${formatShare(killed)} killed`;
};

/** How many runs killed, or cleared a group, and how the rest ended, or how the one fight did. */
export const killedWords = (fight: Fight, duration: number): string => {
  const { spread, timeToKill, timeline } = fight;
  if (timeline.group !== undefined) return clearedWords(fight, timeline.group, duration);
  const length = formatSeconds(duration);
  if (spread === undefined) {
    return timeToKill === undefined
      ? `Lived through ${length}`
      : `Killed in ${formatSeconds(timeToKill)}`;
  }
  if (spread.killed === 0) return `None killed · every run fought ${length}`;
  if (spread.killed === 1) return 'All killed';
  return `${killedOf(spread)} · ${formatShare(1 - spread.killed)} lived through ${length}`;
};

type RunValues = {
  readonly unit: RunUnit;
  readonly runs: readonly number[];
  readonly values: readonly number[];
  readonly dps: readonly number[];
};

/** What a histogram of the runs counts, by its unit. */
export const HISTOGRAM_LABELS = {
  seconds: 'Runs by time to kill, fastest first',
  group: 'Runs by time to clear, fastest first',
  dps: 'Runs by DPS, best first',
} as const;

/**
 * What the runs are measured by: the times of those that killed, where any did, else every run's
 * DPS, and which run each value is.
 */
export const runValuesOf = ({ each }: Spread): RunValues => {
  const killers = each.flatMap(({ timeToKill }, run) => (timeToKill === undefined ? [] : [run]));
  const runs = killers.length > 0 ? killers : each.map((_, run) => run);
  const dps = runs.map((run) => {
    const { damage = 0, lasted = 1 } = each[run] ?? {};
    return damage / lasted;
  });
  return killers.length > 0
    ? { unit: 'seconds', runs, values: runs.map((run) => each[run]?.timeToKill ?? 0), dps }
    : { unit: 'dps', runs, values: dps, dps };
};

/** The runs in a line, folded: "None killed · top 10% 3,519 DPS · median 3,363 DPS · …". */
export const foldedWords = (fight: Fight, duration: number): string => {
  const { spread } = fight;
  if (spread === undefined) {
    const dps = (fight.direct + fight.dot) / fight.lasted;
    return `${killedWords(fight, duration)} · ${runValueWords('dps', dps)}`;
  }
  const { unit, values } = runValuesOf(spread);
  const marks = quantileWordsOf(values, unit).map(
    ({ label, words }) => `${label.toLowerCase()} ${words}`,
  );
  const { group } = fight.timeline;
  const ended = group === undefined ? killedOf(spread) : clearedWords(fight, group, duration);
  return [ended, ...marks].join(' · ');
};

const sourceWords = (what: DamageSource, library: Library) => {
  if (what.kind === 'direct') return 'Direct hits';
  if (what.kind === 'extra') return what.source.name;
  const status = library.statuses.get(what.status);
  const name = status?.name ?? what.status;
  return status?.dot?.fuse === undefined ? `${name} ticks` : name;
};

const sourceColor = (what: DamageSource) => {
  if (what.kind === 'direct') return theme.color.crit.white;
  if (what.kind === 'extra') return theme.color.accent.base;
  return STATUS_COLORS.get(what.status) ?? theme.color.text.muted;
};

/** Each source's share of the damage, DoT hatched in its status's colour. */
export const sourceSharesOf = ({ sources }: Summary, library: Library): readonly Share[] =>
  sources.map(({ share, ...what }) => ({
    id:
      what.kind === 'direct'
        ? 'direct'
        : `${what.kind}:${what.kind === 'extra' ? what.source.id : what.status}`,
    label: sourceWords(what, library),
    value: share,
    color: sourceColor(what),
    isHatched: what.kind === 'ticks',
  }));

/** Each crit tier's share of the hits, in its own colour. */
export const critSharesOf = ({ crits }: Summary): readonly Share[] =>
  crits.map(({ tier, share }) => ({
    id: String(tier),
    ...tierOf(tier),
    value: share,
  }));
