import type { Library } from '@abacus/data/load/library';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { SimulationResult } from '@abacus/engine';

import { formatDamage, formatStat } from '@/format/numbers';
import type { Bar } from '@/graphs/series';
import { theme } from '@/theme/Theme.css';

import type { SeriesId } from './layout';

const TIERS = ['white', 'yellow', 'orange', 'red', 'red1', 'red2', 'red3'] as const;
const STATUS_COLORS = new Map(Object.entries(theme.color.status));

/** Seconds a bar may sum, shortest first. */
const BINS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 30, 60] as const;
/** More bars than this are too narrow to tell apart. */
const MOST_BARS = 120;

/** Seconds each bar sums: the shortest that keeps a fight this long to 120 bars. */
export const binOf = (lasted: number) => BINS.find((bin) => lasted / bin <= MOST_BARS) ?? 60;

export const statusColor = (status: string) => STATUS_COLORS.get(status) ?? theme.color.text.muted;

/** A damage type in the colour of the status it procs. */
const typeColor = (type: DamageType, library: Library) => {
  const proc = library.damageTypes.get(type)?.proc;
  return proc === undefined ? theme.color.text.muted : statusColor(proc);
};

/** A part of each bar: its damage in each of the engine's steps. */
type Part = {
  readonly key: string;
  readonly color: string;
  readonly isHatched?: boolean;
  readonly values: readonly number[];
};

type Of = { readonly series: readonly SeriesId[]; readonly library: Library };

const partsOf = ({ timeline }: SimulationResult, { series, library }: Of): readonly Part[] => {
  const { tiers, types, ticks } = timeline.dealt;
  const has = (id: SeriesId) => series.includes(id);
  return [
    ...(has('crits') ? tiers : []).map(({ tier, values }) => ({
      key: `tier-${String(tier)}`,
      color: theme.color.crit[TIERS[Math.min(tier, TIERS.length - 1)] ?? 'white'],
      values,
    })),
    ...(has('types') ? types : []).map(({ type, values }) => ({
      key: type,
      color: typeColor(type, library),
      values,
    })),
    ...(has('dot') ? ticks : []).map(({ status, values }) => ({
      key: status,
      color: statusColor(status),
      isHatched: true,
      values,
    })),
  ];
};

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** Each bar: a stretch of `bin` seconds, and what each part dealt in it, DoT hatched on top. */
export const barsOf = (fight: SimulationResult, of: Of): readonly Bar[] => {
  const { lasted, timeline } = fight;
  const bin = binOf(lasted);
  const per = Math.max(Math.round(bin / timeline.dealt.step), 1);
  const parts = partsOf(fight, of);
  return Array.from({ length: Math.ceil(lasted / bin - 1e-9) }, (_, index) => {
    const t = index * bin;
    const segments = parts
      .map(({ values, ...part }) => ({
        ...part,
        value: sum(values.slice(index * per, (index + 1) * per)),
      }))
      .filter(({ value }) => value > 0);
    const direct = sum(
      segments.filter(({ isHatched }) => isHatched !== true).map(({ value }) => value),
    );
    const dot = sum(
      segments.filter(({ isHatched }) => isHatched === true).map(({ value }) => value),
    );
    const until = Math.min(t + bin, lasted);
    return {
      id: `bar-${String(index)}`,
      t,
      until,
      label: `${formatStat(t)} to ${formatStat(until)} s: ${formatDamage(direct)} direct, ${formatDamage(dot)} DoT`,
      segments,
    };
  });
};
