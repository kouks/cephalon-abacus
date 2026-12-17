import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { type AttackWords, capitalised, counted } from '@/format/attackWords';
import { formatShort, formatStat } from '@/format/numbers';
import type { Bar, BarTip } from '@/graphs/series';

import type { SeriesId } from './layout';
import { type Line, linesOf, valueAt } from './lines';
import { pelletsIn, type Shot, shotsOf } from './shots';
import { lineWords } from './table';

type Hit = SimulationResult['trace'][number];
type Tick = SimulationResult['ticks'][number];

type Stretch = Pick<Bar, 't' | 'until'>;

const EPSILON = 1e-9;

const isIn = (t: number, { t: from, until }: Stretch) => t >= from - EPSILON && t < until - EPSILON;

/** "Shot 13 · 9 pellets", or "2 shots · 18 pellets"; nothing where no shot fired. */
const headingOf = (shots: readonly Shot[], words: AttackWords) => {
  const [shot] = shots;
  if (shot === undefined) return undefined;
  const pellets = counted(pelletsIn(shots.flatMap(({ hits }) => hits)), words.pellet);
  const what =
    shots.length === 1
      ? `${capitalised(words.shot)} ${String(shot.number)}`
      : counted(shots.length, words.shot);
  return `${what} · ${pellets}`;
};

type Segment = Bar['segments'][number];

/** A crit tier's pellets, where the run drew them, or a status's ticks. */
const detailOf = (
  { key, isHatched }: Segment,
  { hits, ticks }: { readonly hits: readonly Hit[]; readonly ticks: readonly Tick[] },
  { pellet }: AttackWords,
) => {
  if (isHatched === true)
    return counted(ticks.filter(({ status }) => status === key).length, 'tick');
  if (!key.startsWith('tier-') || hits.every(({ critTier }) => critTier === undefined)) {
    return undefined;
  }
  return counted(hits.filter(({ critTier }) => `tier-${String(critTier)}` === key).length, pellet);
};

/** "2 Bleed, 1 Impact": the statuses the hits inflicted, shares of one in expected value. */
const inflictedOf = (hits: readonly Hit[], library: Library) => {
  const counts = new Map<string, number>();
  for (const { procs, share = 1 } of hits) {
    for (const { status, count } of procs)
      counts.set(status, (counts.get(status) ?? 0) + share * count);
  }
  return [...counts]
    .map(
      ([status, count]) => `${formatStat(count)} ${library.statuses.get(status)?.name ?? status}`,
    )
    .join(', ');
};

/** Each line the graph draws, at its value as the bar starts: "Combo counter 143 · 8x" (ABA-423). */
const lineNotesOf = (lines: readonly Line[], t: number, words: AttackWords) =>
  lines.map((line) => ({
    key: line.id,
    label: line.label,
    value: lineWords(line, valueAt(line.points, t), words),
  }));

type Of = {
  readonly series: readonly SeriesId[];
  readonly library: Library;
  readonly words: AttackWords;
};

/**
 * What each bar's tooltip says: its stretch, its shots, each part's damage, what it inflicted, and
 * the graph's lines as it starts.
 */
export const tipsOf = (fight: SimulationResult, { series, library, words }: Of) => {
  const { trace, ticks } = fight;
  const shots = shotsOf(trace);
  const lines = linesOf(fight, series);
  return (stretch: Stretch, segments: readonly Segment[]): BarTip | undefined => {
    if (segments.length === 0) return undefined;
    const fired = shots.filter(({ t }) => isIn(t, stretch));
    const hits = fired.flatMap((shot) => shot.hits);
    const ticked = ticks.filter(({ t }) => isIn(t, stretch));
    const inflicted = segments.some(({ isHatched }) => isHatched !== true)
      ? inflictedOf(hits, library)
      : '';
    const heading = headingOf(fired, words);
    return {
      title: `${formatStat(stretch.t)} to ${formatStat(stretch.until)} s`,
      ...(heading !== undefined && { heading }),
      rows: segments.map((segment) => {
        const detail = detailOf(segment, { hits, ticks: ticked }, words);
        return {
          key: segment.key,
          label: segment.label ?? segment.key,
          value: formatShort(segment.value),
          color: segment.color,
          ...(detail !== undefined && { detail }),
        };
      }),
      notes: [
        ...(inflicted === '' ? [] : [{ key: 'inflicts', label: 'Inflicts', value: inflicted }]),
        ...lineNotesOf(lines, stretch.t, words),
      ],
      ...(heading !== undefined && { hint: `Click the bar for its ${words.pellet}s` }),
    };
  };
};
