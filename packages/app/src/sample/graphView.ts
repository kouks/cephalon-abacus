import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import type { AttackWords } from '@/format/attackWords';
import { formatShort } from '@/format/numbers';
import type { Mark } from '@/graphs/events';
import type { Bar } from '@/graphs/series';
import type { Range } from '@/graphs/time';

import { barsOf, totalsOf } from './bars';
import { type Graph, SERIES } from './layout';
import { type Line, linesOf, valueAt } from './lines';
import { lineWords, sideOf, ticksOf } from './table';

/** What every graph draws against: the run, the events and window shown, and the bar picked. */
export type GraphContext = {
  readonly fight: SimulationResult;
  readonly library: Library;
  readonly words: AttackWords;
  readonly marks: readonly Mark[];
  readonly window: Range | undefined;
  readonly selected: string | undefined;
  readonly onSelect: (id: string) => void;
};

const tallest = (bars: readonly Bar[]) =>
  Math.max(0, ...bars.map(({ segments }) => segments.reduce((sum, { value }) => sum + value, 0)));

type Legend = { readonly end: number; readonly words: AttackWords };

/** Each part of the bars and each line, with what it dealt in the window or was at its end. */
const legendOf = (bars: readonly Bar[], lines: readonly Line[], { end, words }: Legend) => [
  ...totalsOf(bars).map(({ key, label, color, isHatched, value }) => ({
    id: key,
    label: label ?? key,
    color,
    kind: isHatched === true ? ('dot' as const) : ('bar' as const),
    value: formatShort(value),
  })),
  ...lines.map((line) => ({
    id: line.id,
    label: line.label,
    color: line.color,
    kind: line.isDashed ? ('dashed' as const) : ('line' as const),
    value: lineWords(line, valueAt(line.points, end), words),
  })),
];

type Shown = { readonly start: number; readonly end: number };

/** Where the plots start and end: the window's edges, or the whole run's. */
export const shownIn = (window: Range | undefined, lasted: number): Shown => ({
  start: window?.from ?? 0,
  end: window?.until ?? lasted,
});

/** The bars' slider, each bar's tooltip, and the bar picked. */
const barsPropsOf = (graph: Graph, bars: readonly Bar[], context: GraphContext & Shown) => ({
  label: graph.title,
  bars,
  start: context.start,
  end: context.end,
  onSelect: context.onSelect,
  ...(context.selected !== undefined && { selected: context.selected }),
});

/** A graph as drawn in the window: its bars and lines, its legend and its scales. */
export const graphViewOf = (graph: Graph, context: GraphContext) => {
  const { fight, library, words, window } = context;
  const shown = shownIn(window, fight.lasted);
  const hasBars = graph.series.some((id) => SERIES[id].kind === 'bars');
  const bars = hasBars ? barsOf(fight, { series: graph.series, library, words, window }) : [];
  const lines = linesOf(fight, graph.series);
  return {
    isEmpty: !hasBars && lines.length === 0,
    legend: legendOf(bars, lines, { end: shown.end, words }),
    scale: hasBars ? ticksOf(tallest(bars)) : [],
    side: sideOf(lines),
    bars: hasBars ? barsPropsOf(graph, bars, { ...context, ...shown }) : undefined,
    lines: lines.map(({ id, points, most, color, isDashed }) => ({
      id,
      points,
      ...shown,
      most,
      color,
      isDashed,
    })),
  };
};
