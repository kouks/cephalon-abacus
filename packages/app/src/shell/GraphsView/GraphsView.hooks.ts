import { useId, useState } from 'react';

import { formatStat } from '@/format/numbers';
import { marksOf } from '@/graphs/events';
import type { Range } from '@/graphs/time';
import { availableOf } from '@/sample/available';
import { barsOf, binOf } from '@/sample/bars';
import { type Draft, dialogOf, graphRowOf, shownOf, togglesOf } from '@/sample/controls';
import { eventsOf } from '@/sample/events';
import { graphViewOf, shownIn } from '@/sample/graphView';
import { dealtTableOf } from '@/sample/dealt';
import type { Split } from '@/sample/dealtLines';
import { picksOf } from '@/sample/picks';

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

const SPLIT_OPTIONS = [
  { id: 'source', label: 'By source' },
  { id: 'tier', label: 'By crit tier' },
  { id: 'type', label: 'By damage type' },
] as const;

/** What the window dealt, split by source, crit tier or damage type, direct hits open to start. */
const useDealt = ({ fight, library, window }: GraphsViewProps) => {
  const [split, setSplit] = useState<Split>('source');
  const headingId = useId();
  const { words, first, rows, total } = dealtTableOf(fight, library, { window, split });
  return {
    headingId,
    words,
    split: {
      label: 'Split the damage',
      options: SPLIT_OPTIONS,
      value: split,
      onChange: (id: string) =>
        setSplit(SPLIT_OPTIONS.find((option) => option.id === id)?.id ?? split),
    },
    table: { label: 'What it dealt', first, rows, total, defaultExpanded: ['direct'] },
  };
};

/** The overview, the graphs to turn on, the events lane, each graph in the window, and the axis. */
export const useGraphsView = (props: GraphsViewProps) => {
  const { fight, library, window, graphs, picked, onPick } = props;
  const [draft, setDraft] = useState<Draft>();
  const layout = { graphs, change: props.onGraphs, has: availableOf(fight) };
  const events = eventsOf(fight);
  const marks = marksOf(events, props.shown);
  const { start, end } = shownIn(window, fight.lasted);
  const pickFor = picksOf({ fight, library, window, picked, onPick });
  const dealt = useDealt(props);
  return {
    overview: overviewOf(props, marks),
    toggles: togglesOf(layout),
    onCustom: () => setDraft({ title: 'Custom', series: [] }),
    lane: { events, start, end, shown: props.shown, onToggle: props.onToggleKind },
    graphs: shownOf(graphs, layout.has).map((graph) => {
      const { selected, onSelect, panel } = pickFor(graph.id);
      const context = { fight, library, marks, window, selected, onSelect };
      const { bars, lines, table, legend, scale, side } = graphViewOf(graph, context);
      const index = graphs.indexOf(graph);
      const row = { ...graphRowOf(graph, index, layout), legend, scale, side, start, end, marks };
      return { key: graph.id, row, bars, lines, table, panel };
    }),
    axis: { start, end, label: `${formatStat(binOf(end - start))} s a bar` },
    dealt,
    dialog: dialogOf(draft, setDraft, layout),
  };
};
