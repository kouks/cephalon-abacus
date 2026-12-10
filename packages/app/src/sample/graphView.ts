import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { formatCompact } from '@/format/numbers';
import type { Mark } from '@/graphs/events';
import type { Bar } from '@/graphs/series';
import type { Range } from '@/graphs/time';

import { barsOf } from './bars';
import { type Graph, SERIES } from './layout';
import { linesOf } from './lines';
import { rowsOf } from './rows';
import { sideOf, tableOf } from './table';

/** What every graph draws against: the run, the events and range shown, and the bar picked. */
export type GraphContext = {
  readonly fight: SimulationResult;
  readonly library: Library;
  readonly marks: readonly Mark[];
  readonly range: Range | undefined;
  readonly onRange: (range: Range | undefined) => void;
  readonly selected: string | undefined;
  readonly onSelect: (id: string) => void;
};

const tallest = (bars: readonly Bar[]) =>
  Math.max(0, ...bars.map(({ segments }) => segments.reduce((sum, { value }) => sum + value, 0)));

/** Whether a graph draws a plot: bars or lines the run has. */
export const hasPlot = (graph: Graph, fight: SimulationResult) =>
  graph.series.some((id) => SERIES[id].kind === 'bars') || linesOf(fight, graph.series).length > 0;

/** The plot of a graph's bars and lines, a drag across it picking the range; its edges are keys where `hasEdges`. */
const plotOf = (graph: Graph, context: GraphContext, hasEdges: boolean) => {
  const { fight, library, range, selected } = context;
  const end = fight.lasted;
  const hasBars = graph.series.some((id) => SERIES[id].kind === 'bars');
  const bars = hasBars ? barsOf(fight, { series: graph.series, library }) : [];
  const lines = linesOf(fight, graph.series);
  return {
    top: hasBars ? formatCompact(tallest(bars)) : '',
    side: sideOf(lines) ?? '',
    legend: lines.map(({ id, label, color, isDashed }) => ({ id, label, color, isDashed })),
    range: {
      label: 'Time range',
      end,
      onChange: context.onRange,
      hasEdges,
      ...(range && { range }),
    },
    bars: hasBars
      ? {
          label: graph.title,
          bars,
          end,
          onSelect: context.onSelect,
          ...(selected !== undefined && { selected }),
        }
      : undefined,
    lines: lines.map(({ id, points, most, color, isDashed }) => ({
      id,
      points,
      end,
      most,
      color,
      isDashed,
    })),
    table: { caption: graph.title, ...tableOf({ lasted: end, bars, lines }) },
  };
};

/** A graph as drawn: its plot where it has one, a row for each buff or status, and its numbers. */
export const graphViewOf = (graph: Graph, context: GraphContext, hasEdges: boolean) => {
  const plot = hasPlot(graph, context.fight) ? plotOf(graph, context, hasEdges) : undefined;
  const rows = rowsOf(context.fight, graph.series, context.library);
  return { plot, rows, isEmpty: plot === undefined && rows.length === 0 };
};
