import { useState } from 'react';

import { formatStat } from '@/format/numbers';
import { marksOf } from '@/graphs/events';
import type { Range } from '@/graphs/time';
import { availableOf } from '@/sample/available';
import { barsOf, binOf } from '@/sample/bars';
import { type Draft, dialogOf, graphRowOf, shownOf, togglesOf } from '@/sample/controls';
import { eventsOf } from '@/sample/events';
import { graphViewOf, shownIn } from '@/sample/graphView';

import type { GraphsViewProps } from './GraphsView';

/** The whole run in small, a drag across it picking the window, which it shows as a band. */
const overviewOf = (props: GraphsViewProps, marks: ReturnType<typeof marksOf>) => {
  const { fight, library, window, onWindow } = props;
  const end = fight.lasted;
  const range: Range | undefined = window;
  return {
    end,
    marks: [
      ...marks,
      ...(range ? [{ id: 'window', t: range.from, until: range.until, isRange: true }] : []),
    ],
    range: { label: 'Window', end, onChange: onWindow, ...(range && { range }) },
    bars: {
      label: 'The whole run',
      bars: barsOf(fight, { series: ['crits', 'dot'], library }),
      end,
    },
    reset: range && { onPress: () => onWindow(undefined) },
  };
};

/** The overview, the graphs to turn on, the events lane, each graph in the window, and the axis. */
export const useGraphsView = (props: GraphsViewProps) => {
  const { fight, library, window, graphs, selected, onSelect } = props;
  const [draft, setDraft] = useState<Draft>();
  const layout = { graphs, change: props.onGraphs, has: availableOf(fight) };
  const events = eventsOf(fight);
  const marks = marksOf(events, props.shown);
  const { start, end } = shownIn(window, fight.lasted);
  const context = { fight, library, marks, window, selected, onSelect };
  return {
    overview: overviewOf(props, marks),
    toggles: togglesOf(layout),
    onCustom: () => setDraft({ title: 'Custom', series: [] }),
    lane: { events, start, end, shown: props.shown, onToggle: props.onToggleKind },
    graphs: shownOf(graphs, layout.has).map((graph) => {
      const { bars, lines, table, legend, scale, side } = graphViewOf(graph, context);
      const index = graphs.indexOf(graph);
      const row = { ...graphRowOf(graph, index, layout), legend, scale, side, start, end, marks };
      return { key: graph.id, row, bars, lines, table };
    }),
    axis: { start, end, label: `${formatStat(binOf(end - start))} s a bar` },
    dialog: dialogOf(draft, setDraft, layout),
  };
};
