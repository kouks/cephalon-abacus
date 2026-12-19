import { useId, useState } from 'react';

import { formatStat } from '@/format/numbers';
import { marksOf } from '@/graphs/events';
import { availableOf } from '@/sample/available';
import { binOf } from '@/sample/bars';
import { type Draft, dialogOf, graphRowOf, shownOf, togglesOf } from '@/sample/controls';
import { eventsOf } from '@/sample/events';
import { graphViewOf, shownIn } from '@/sample/graphView';
import { killsOf, targetLaneOf } from '@/sample/kills';
import { dealtTableOf } from '@/sample/dealt';
import type { Split } from '@/sample/dealtLines';
import { picksOf } from '@/sample/picks';

import { defined } from '@/ui/props';

import type { GraphsViewProps } from './GraphsView';

const SPLIT_OPTIONS = [
  { id: 'source', label: 'By source' },
  { id: 'tier', label: 'By crit tier' },
  { id: 'type', label: 'By damage type' },
] as const;

const GROUP_OPTIONS = [
  ...SPLIT_OPTIONS,
  { id: 'enemy', label: 'By enemy' },
  { id: 'reached', label: 'Target and splash' },
] as const;

/** Open from the start: direct hits, and the target and splash. */
const EXPANDED = ['direct', 'asTarget', 'splash'];

/** What the window dealt, split by source, crit tier or damage type, or in a group by whom it reached. */
const useDealt = ({ fight, library, words: attack, window }: GraphsViewProps) => {
  const [split, setSplit] = useState<Split>('source');
  const headingId = useId();
  const options = fight.timeline.group === undefined ? SPLIT_OPTIONS : GROUP_OPTIONS;
  const { words, ...table } = dealtTableOf(fight, library, {
    window,
    split,
    words: attack,
  });
  return {
    headingId,
    words,
    split: {
      label: 'Split the damage',
      options,
      value: split,
      onChange: (id: string) => setSplit(options.find((option) => option.id === id)?.id ?? split),
    },
    table: { label: 'What it dealt', ...table, defaultExpanded: EXPANDED },
  };
};

/** The overview, the graphs to turn on, the events lane, each graph in the window, and the axis. */
export const useGraphsView = (props: GraphsViewProps) => {
  const { fight, library, words, window, graphs, picked, onPick } = props;
  const [draft, setDraft] = useState<Draft>();
  const layout = { graphs, change: props.onGraphs, has: availableOf(fight) };
  const events = eventsOf(fight);
  const marks = marksOf(events, props.shown);
  const { start, end } = shownIn(window, fight.lasted);
  const pickFor = picksOf({ fight, library, words, window, picked, onPick });
  const dealt = useDealt(props);
  const targets = targetLaneOf(fight, library);
  return {
    overview: { fight, library, onWindow: props.onWindow, marks, ...(window && { window }) },
    toggles: togglesOf(layout),
    onCustom: () => setDraft({ title: 'Custom', series: [] }),
    lane: {
      ...{ events, start, end, shown: props.shown, onToggle: props.onToggleKind },
      ...defined({ kills: killsOf(fight, library) }),
    },
    targets: targets && { ...targets, start, end, marks },
    graphs: shownOf(graphs, layout.has).map((graph) => {
      const { selected, onSelect, panel } = pickFor(graph.id);
      const context = { fight, library, words, marks, window, selected, onSelect };
      const { bars, lines, legend, scale, side } = graphViewOf(graph, context);
      const index = graphs.indexOf(graph);
      const row = { ...graphRowOf(graph, index, layout), legend, scale, side, start, end, marks };
      return { key: graph.id, row, bars, lines, panel };
    }),
    axis: { start, end, label: `${formatStat(binOf(end - start))} s a bar` },
    dealt,
    dialog: dialogOf(draft, setDraft, layout),
  };
};
