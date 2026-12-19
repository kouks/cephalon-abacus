import type { Library } from '@abacus/data/load/library';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { SimulationResult } from '@abacus/engine';

import type { AttackWords } from '@/format/attackWords';
import { formatShort, formatStat } from '@/format/numbers';
import type { Bar } from '@/graphs/series';
import { tierOf } from '@/graphs/tiers';
import type { Range } from '@/graphs/time';
import { theme } from '@/theme/Theme.css';

import type { SeriesId } from './layout';
import { reachedParts } from './reached';
import { tipsOf } from './tips';

const STATUS_COLORS = new Map(Object.entries(theme.color.status));

/** Seconds a bar may sum, shortest first. */
const BINS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 30, 60] as const;
/** More bars than this are too narrow to tell apart. */
const MOST_BARS = 120;

/** Seconds each bar sums: the shortest that keeps a stretch this long to 120 bars. */
export const binOf = (lasted: number) => BINS.find((bin) => lasted / bin <= MOST_BARS) ?? 60;

export const statusColor = (status: string) => STATUS_COLORS.get(status) ?? theme.color.text.muted;

/** A damage type in the colour of the status it procs. */
export const typeColor = (type: DamageType, library: Library) => {
  const proc = library.damageTypes.get(type)?.proc;
  return proc === undefined ? theme.color.text.muted : statusColor(proc);
};

/** A part of each bar: its damage in each of the engine's steps. */
type Part = {
  readonly key: string;
  readonly label: string;
  readonly color: string;
  readonly isHatched?: boolean;
  readonly values: readonly number[];
};

export type Of = {
  readonly series: readonly SeriesId[];
  readonly library: Library;
  /** The weapon's words for its shots and pellets, which the tooltips say. */
  readonly words: AttackWords;
  /** The stretch shown: the whole run where absent. */
  readonly window?: Range | undefined;
};

const partsOf = (fight: SimulationResult, { series, library }: Of): readonly Part[] => {
  const { tiers, types, ticks } = fight.timeline.dealt;
  const has = (id: SeriesId) => series.includes(id);
  return [
    ...(has('crits') ? tiers : []).map(({ tier, values }) => ({
      key: `tier-${String(tier)}`,
      ...tierOf(tier),
      values,
    })),
    ...(has('types') ? types : []).map(({ type, values }) => ({
      key: type,
      label: library.damageTypes.get(type)?.name ?? type,
      color: typeColor(type, library),
      values,
    })),
    ...(has('reached') ? reachedParts(fight) : []),
    ...(has('dot') ? ticks : []).map(({ status, values }) => ({
      key: status,
      label: library.statuses.get(status)?.name ?? status,
      color: statusColor(status),
      isHatched: true,
      values,
    })),
  ];
};

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** A bar's stretch: the engine's steps from `index`, `per` of them, cut to the window. */
type Bin = {
  readonly index: number;
  readonly per: number;
  readonly t: number;
  readonly until: number;
};

/** The stretches the window's bars sum, `binOf` its length each, from the step it starts in. */
export const binsOf = (fight: SimulationResult, window?: Range): readonly Bin[] => {
  const { from, until } = window ?? { from: 0, until: fight.lasted };
  const { step } = fight.timeline.dealt;
  const per = Math.max(Math.round(binOf(until - from) / step), 1);
  const first = Math.floor(from / step + 1e-9);
  const count = Math.max(Math.ceil((until / step - first) / per - 1e-9), 0);
  return Array.from({ length: count }, (_, at) => {
    const index = first + at * per;
    return {
      index,
      per,
      t: Math.max(index * step, from),
      until: Math.min((index + per) * step, until, fight.lasted),
    };
  });
};

const totalOf = (segments: Bar['segments'], isHatched: boolean) =>
  sum(segments.filter((each) => (each.isHatched === true) === isHatched).map(({ value }) => value));

/** Each bar: a stretch of the window, and what each part dealt in it, DoT hatched on top. */
export const barsOf = (fight: SimulationResult, of: Of): readonly Bar[] => {
  const parts = partsOf(fight, of);
  const tips = tipsOf(fight, of);
  return binsOf(fight, of.window).map(({ index, per, t, until }) => {
    const segments = parts
      .map(({ values, ...part }) => ({ ...part, value: sum(values.slice(index, index + per)) }))
      .filter(({ value }) => value > 0);
    const tip = tips({ t, until }, segments);
    const words = `${formatShort(totalOf(segments, false))} direct, ${formatShort(totalOf(segments, true))} DoT`;
    return {
      id: `bar-${String(index)}`,
      t,
      until,
      label: `${formatStat(t)} to ${formatStat(until)} s: ${words}`,
      ...(tip !== undefined && { tip }),
      segments,
    };
  });
};

/** What each part of the bars dealt in all, those that dealt any: a graph's legend. */
export const totalsOf = (bars: readonly Bar[]) => {
  const totals = new Map<string, Bar['segments'][number]>();
  for (const segment of bars.flatMap(({ segments }) => segments)) {
    const kept = totals.get(segment.key);
    totals.set(segment.key, { ...segment, value: (kept?.value ?? 0) + segment.value });
  }
  return [...totals.values()];
};

/** The bars as one part each, in one colour: the overview's, which shows where the damage fell. */
export const plainBarsOf = (bars: readonly Bar[]): readonly Bar[] =>
  bars.map((bar) => {
    const value = sum(bar.segments.map((segment) => segment.value));
    const color = theme.color.text.muted;
    return { ...bar, segments: value > 0 ? [{ key: 'all', value, color }] : [] };
  });
