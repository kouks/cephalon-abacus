import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { formatDamage, formatStat } from '@/format/numbers';
import type { Bar, BarTip } from '@/graphs/series';

type Hit = SimulationResult['trace'][number];
type Tick = SimulationResult['ticks'][number];

/** A shot: the weapon's own hits at one moment, its pellets, numbered from the run's first. */
export type Shot = { readonly number: number; readonly t: number; readonly hits: readonly Hit[] };

type Stretch = Pick<Bar, 't' | 'until'>;

const EPSILON = 1e-9;

const isIn = (t: number, { t: from, until }: Stretch) => t >= from - EPSILON && t < until - EPSILON;

/** "1 pellet", "9 pellets", "0.4 ticks" in expected value. */
const counted = (count: number, one: string) =>
  `${formatStat(count)} ${count === 1 ? one : `${one}s`}`;

/** The run's shots, in order: extra hits are a module's, not the weapon's. */
export const shotsOf = (trace: readonly Hit[]): readonly Shot[] => {
  const shots: { number: number; t: number; hits: Hit[] }[] = [];
  for (const hit of trace) {
    if (hit.extraOf !== undefined) continue;
    const last = shots.at(-1);
    if (last !== undefined && Math.abs(last.t - hit.t) < EPSILON) last.hits.push(hit);
    else shots.push({ number: shots.length + 1, t: hit.t, hits: [hit] });
  }
  return shots;
};

/** "Shot 13 · 9 pellets", or "2 shots · 18 pellets"; nothing where no shot fired. */
const headingOf = (shots: readonly Shot[]) => {
  const [shot] = shots;
  if (shot === undefined) return undefined;
  const pellets = counted(
    shots.reduce((sum, { hits }) => sum + hits.length, 0),
    'pellet',
  );
  const what = shots.length === 1 ? `Shot ${String(shot.number)}` : counted(shots.length, 'shot');
  return `${what} · ${pellets}`;
};

type Segment = Bar['segments'][number];

/** A crit tier's pellets, where the run drew them, or a status's ticks. */
const detailOf = ({ key, isHatched }: Segment, hits: readonly Hit[], ticks: readonly Tick[]) => {
  if (isHatched === true)
    return counted(ticks.filter(({ status }) => status === key).length, 'tick');
  if (!key.startsWith('tier-') || hits.every(({ critTier }) => critTier === undefined)) {
    return undefined;
  }
  return counted(
    hits.filter(({ critTier }) => `tier-${String(critTier)}` === key).length,
    'pellet',
  );
};

/** "2 Bleed, 1 Impact": the statuses the hits inflicted, shares of one in expected value. */
const inflictedOf = (hits: readonly Hit[], library: Library) => {
  const counts = new Map<string, number>();
  for (const { status, count } of hits.flatMap(({ procs }) => procs)) {
    counts.set(status, (counts.get(status) ?? 0) + count);
  }
  return [...counts]
    .map(
      ([status, count]) => `${formatStat(count)} ${library.statuses.get(status)?.name ?? status}`,
    )
    .join(', ');
};

/** What each bar's tooltip says: its stretch, its shots, each part's damage, and what it inflicted. */
export const tipsOf = ({ trace, ticks }: SimulationResult, library: Library) => {
  const shots = shotsOf(trace);
  return (stretch: Stretch, segments: readonly Segment[]): BarTip | undefined => {
    if (segments.length === 0) return undefined;
    const fired = shots.filter(({ t }) => isIn(t, stretch));
    const hits = fired.flatMap((shot) => shot.hits);
    const ticked = ticks.filter(({ t }) => isIn(t, stretch));
    const inflicted = segments.some(({ isHatched }) => isHatched !== true)
      ? inflictedOf(hits, library)
      : '';
    const heading = headingOf(fired);
    return {
      title: `${formatStat(stretch.t)} to ${formatStat(stretch.until)} s`,
      ...(heading !== undefined && { heading }),
      rows: segments.map((segment) => {
        const detail = detailOf(segment, hits, ticked);
        return {
          key: segment.key,
          label: segment.label ?? segment.key,
          value: formatDamage(segment.value),
          color: segment.color,
          ...(detail !== undefined && { detail }),
        };
      }),
      notes: inflicted === '' ? [] : [{ key: 'inflicts', label: 'Inflicts', value: inflicted }],
    };
  };
};
