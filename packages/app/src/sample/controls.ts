import { missingOf, offeredIn } from './available';
import {
  CUSTOM,
  type Graph,
  movedDown,
  movedUp,
  SERIES,
  SERIES_IDS,
  type SeriesId,
  templatesFor,
  templatesOf,
  withChanged,
  withGraph,
  withSeries,
} from './layout';

/** The graphs as laid out, what changes them, and the series the run on screen has. */
export type Layout = {
  readonly graphs: readonly Graph[];
  readonly change: (next: readonly Graph[]) => void;
  readonly has: readonly SeriesId[];
};

const seriesOf = (id: string) => SERIES_IDS.find((each) => each === id);

/** A graph's row: its series to show and hide, and what renames, moves and removes it. */
export const graphRowOf = (graph: Graph, index: number, { graphs, change, has }: Layout) => {
  const edit = (edited: (graph: Graph) => Graph) => {
    change(withChanged(graphs, graph.id, edited));
  };
  return {
    title: graph.title,
    // What the run lacks stays in the layout, for runs that have it, but isn't offered on this one.
    series: has.map((id) => ({ id, label: SERIES[id].label, isShown: graph.series.includes(id) })),
    isFirst: index === 0,
    isLast: index === graphs.length - 1,
    onRename: (title: string) => edit((each) => ({ ...each, title })),
    onToggleSeries: (id: string) => {
      const toggled = seriesOf(id);
      if (toggled === undefined) return;
      edit((each) => ({
        ...each,
        series: withSeries(each.series, toggled, !each.series.includes(toggled)),
      }));
    },
    onMoveUp: () => change(movedUp(graphs, graph.id)),
    onMoveDown: () => change(movedDown(graphs, graph.id)),
    onRemove: () => change(graphs.filter((each) => each.id !== graph.id)),
  };
};

/** A toggle for each template the run has a series of, and each graph the player put together. */
export const togglesOf = ({ graphs, change, has }: Layout) => {
  const custom = graphs.filter(
    ({ id }) => !templatesOf(has).some((template) => template.id === id),
  );
  return [...templatesFor(has), ...custom].map((template) => {
    const graph = graphs.find(({ id }) => id === template.id);
    return {
      id: template.id,
      label: graph?.title ?? template.title,
      isSelected: graph !== undefined,
      onChange: (isOn: boolean) => {
        change(isOn ? withGraph(graphs, template) : graphs.filter(({ id }) => id !== template.id));
      },
    };
  });
};

/** The graphs with one the player put together at the end. */
export const withCustom = (graphs: readonly Graph[], title: string, series: readonly SeriesId[]) =>
  withGraph(graphs, { ...CUSTOM, title, series });

/** The graphs this run draws: those with a series it has. */
export const shownOf = (graphs: readonly Graph[], has: readonly SeriesId[]) =>
  graphs.filter(({ series }) => series.some((id) => has.includes(id)));

/** A graph being put together in the dialog. */
export type Draft = { readonly title: string; readonly series: readonly SeriesId[] };

const reasonOf = ({ title, series }: Draft) => {
  if (title.trim() === '') return 'A graph needs a title';
  return series.length === 0 ? 'Pick a series for it to draw' : undefined;
};

/** The custom graph dialog: open with a draft, its series each turned on or off, and what adds it. */
export const dialogOf = (
  draft: Draft | undefined,
  setDraft: (draft: Draft | undefined) => void,
  layout: Layout,
) => {
  const kept = draft ?? { title: '', series: [] };
  const reason = reasonOf(kept);
  return {
    isOpen: draft !== undefined,
    onOpenChange: (isOpen: boolean) => {
      if (!isOpen) setDraft(undefined);
    },
    title: kept.title,
    onTitle: (title: string) => setDraft({ ...kept, title }),
    series: offeredIn(layout.has).map((id) => ({
      id,
      label: SERIES[id].label,
      isSelected: kept.series.includes(id),
      ...(!layout.has.includes(id) && { disabledReason: missingOf(id) }),
    })),
    onToggle: (id: string, isOn: boolean) => {
      const toggled = seriesOf(id);
      if (toggled !== undefined)
        setDraft({ ...kept, series: withSeries(kept.series, toggled, isOn) });
    },
    ...(reason !== undefined && { addReason: reason }),
    onAdd: () => {
      layout.change(withCustom(layout.graphs, kept.title.trim(), kept.series));
      setDraft(undefined);
    },
  };
};
