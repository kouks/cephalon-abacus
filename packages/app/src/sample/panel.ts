import {
  addableOf,
  type Graph,
  movedUp,
  SERIES,
  SERIES_IDS,
  type SeriesId,
  withChanged,
} from './layout';

/** The graphs as laid out, what changes them, and the series the run on screen has. */
export type Layout = {
  readonly graphs: readonly Graph[];
  readonly change: (next: readonly Graph[]) => void;
  readonly has: readonly SeriesId[];
};

const seriesOf = (id: string) => SERIES_IDS.find((each) => each === id);

/** A graph's panel: its series to add and remove, and what renames, moves and removes it. */
export const panelOf = (graph: Graph, index: number, { graphs, change, has }: Layout) => {
  const edit = (edited: (graph: Graph) => Graph) => {
    change(withChanged(graphs, graph.id, edited));
  };
  const options = (ids: readonly SeriesId[]) => ids.map((id) => ({ id, label: SERIES[id].label }));
  return {
    title: graph.title,
    // What the run lacks stays in the layout, for runs that have it, but isn't shown on this one.
    series: options(graph.series.filter((id) => has.includes(id))),
    addable: options(addableOf(graph, has)),
    isFirst: index === 0,
    onRename: (title: string) => edit((each) => ({ ...each, title })),
    onAddSeries: (id: string) => {
      const added = seriesOf(id);
      if (added !== undefined) edit((each) => ({ ...each, series: [...each.series, added] }));
    },
    onRemoveSeries: (id: string) =>
      edit((each) => ({ ...each, series: each.series.filter((on) => on !== id) })),
    onMoveUp: () => change(movedUp(graphs, graph.id)),
    onRemove: () => change(graphs.filter((each) => each.id !== graph.id)),
  };
};
