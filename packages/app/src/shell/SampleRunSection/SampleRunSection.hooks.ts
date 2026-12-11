import { useId, useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { EVENT_KINDS, type EventKind, type Mark, marksOf } from '@/graphs/events';
import type { Range } from '@/graphs/time';
import { availableOf } from '@/sample/available';
import { barsOf } from '@/sample/bars';
import { eventsOf } from '@/sample/events';
import { graphViewOf, hasPlot } from '@/sample/graphView';
import { type Graph, templatesFor, withGraph } from '@/sample/layout';
import { type Layout, panelOf } from '@/sample/panel';
import { browserStorage, loadGraphs, saveGraphs } from '@/sample/stored';
import { rangeWordsOf, runSummaryOf } from '@/sample/words';

import type { SampleRunSectionProps } from './SampleRunSection';

const ALL_KINDS = Object.keys(EVENT_KINDS) as EventKind[];

/** The graphs, kept in the browser as they change. */
const useGraphs = (storage: SampleRunSectionProps['storage']) => {
  const kept = storage ?? browserStorage();
  const [graphs, setGraphs] = useState(() => loadGraphs(kept));
  return {
    graphs,
    change: (next: readonly Graph[]) => {
      setGraphs(next);
      saveGraphs(kept, next);
    },
  };
};

/** The range and bar picked, kept for the run they were picked on: another run starts without. */
type ForRun<T> = { readonly fight: SimulationResult | undefined; readonly value: T | undefined };

const usePicks = (fight: SimulationResult | undefined) => {
  const [range, setRange] = useState<ForRun<Range>>({ fight, value: undefined });
  const [bar, setBar] = useState<ForRun<string>>({ fight, value: undefined });
  return {
    range: range.fight === fight ? range.value : undefined,
    selected: bar.fight === fight ? bar.value : undefined,
    onRange: (value: Range | undefined) => setRange({ fight, value }),
    onSelect: (value: string) => setBar({ fight, value }),
  };
};

type Picks = ReturnType<typeof usePicks>;
type Shown = { readonly kinds: readonly EventKind[]; readonly set: (kinds: EventKind[]) => void };

/** The event kinds shown, and what shows or hides one. */
const togglesOf = (shown: Shown) => ({
  shown: shown.kinds,
  onToggle: (kind: EventKind, isShown: boolean) =>
    shown.set(isShown ? [...shown.kinds, kind] : shown.kinds.filter((each) => each !== kind)),
});

/** A button for each template not on screen that the run has a series of. */
const templatesOf = (layout: Layout) =>
  templatesFor(layout.graphs, layout.has).map((template) => ({
    key: template.id,
    label: template.title,
    onPress: () => layout.change(withGraph(layout.graphs, template)),
  }));

const bodyOf = (
  fight: SimulationResult,
  library: Library,
  of: { layout: Layout; picks: Picks; shown: Shown },
) => {
  const { layout, picks, shown } = of;
  const events = eventsOf(fight);
  const { range } = picks;
  const marks: readonly Mark[] = [
    ...marksOf(events, shown.kinds),
    ...(range === undefined
      ? []
      : [{ id: 'range', t: range.from, until: range.until, isRange: true }]),
  ];
  const context = { fight, library, marks, ...picks };
  const edgesAt = layout.graphs.findIndex((graph) => hasPlot(graph, fight));
  const picked = barsOf(fight, { series: ['crits', 'dot'], library }).find(
    ({ id }) => id === picks.selected,
  );
  return {
    note:
      range === undefined
        ? 'Drag across a graph to pick a stretch of the run.'
        : rangeWordsOf(fight, range),
    picked: picked === undefined ? undefined : `Picked ${picked.label}`,
    strip: { events, end: fight.lasted, ...togglesOf(shown) },
    graphs: layout.graphs.map((graph, index) => ({
      key: graph.id,
      end: fight.lasted,
      marks,
      panel: panelOf(graph, index, layout),
      ...graphViewOf(graph, context, index === edgesAt),
    })),
    templates: templatesOf(layout),
  };
};

/** The run's graphs as the player laid them out, the events shown, and the range and bar picked. */
export const useSampleRunSection = ({ fight, library, pick, storage }: SampleRunSectionProps) => {
  const layout = useGraphs(storage);
  const picks = usePicks(fight);
  const [kinds, setKinds] = useState<readonly EventKind[]>(ALL_KINDS);
  const headingId = useId();
  if (fight === undefined) {
    return { headingId, summary: undefined, body: undefined, clear: undefined };
  }
  const shown = { kinds, set: setKinds };
  const body = bodyOf(fight, library, {
    layout: { ...layout, has: availableOf(fight) },
    picks,
    shown,
  });
  return {
    headingId,
    summary: runSummaryOf(fight, pick),
    body,
    clear: picks.range === undefined ? undefined : { onPress: () => picks.onRange(undefined) },
  };
};
