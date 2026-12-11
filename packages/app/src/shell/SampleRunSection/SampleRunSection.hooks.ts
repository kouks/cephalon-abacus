import { useId, useState } from 'react';

import type { SimulationResult } from '@abacus/engine';

import { EVENT_KINDS, type EventKind } from '@/graphs/events';
import type { Range } from '@/graphs/time';
import { availableOf } from '@/sample/available';
import { shownOf } from '@/sample/controls';
import type { Graph } from '@/sample/layout';
import type { Picked } from '@/sample/picks';
import { browserStorage, loadGraphs, saveGraphs } from '@/sample/stored';
import { DEFAULT_GROUPS, type Group, lanesOf, rowsShown } from '@/sample/timelineLanes';
import { windowOf, windowsOf, windowWordsOf } from '@/sample/windows';
import { runSummaryOf } from '@/sample/words';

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

/** The window, and the bar and shot picked, kept for the run they were picked on: another run starts without. */
type ForRun<T> = { readonly fight: SimulationResult | undefined; readonly value: T | undefined };

const usePicks = (fight: SimulationResult | undefined) => {
  const [window, setWindow] = useState<ForRun<Range>>({ fight, value: undefined });
  const [picked, setPicked] = useState<ForRun<Picked>>({ fight, value: undefined });
  return {
    window: window.fight === fight ? window.value : undefined,
    picked: picked.fight === fight ? picked.value : undefined,
    onWindow: (value: Range | undefined) => setWindow({ fight, value }),
    onPick: (value: Picked | undefined) => setPicked({ fight, value }),
  };
};

type Picks = ReturnType<typeof usePicks>;

/** The window's Select, its numbers, and what goes back to the whole run. */
const windowBarOf = (fight: SimulationResult, { window, onWindow }: Picks) => {
  const windows = windowsOf(fight, window);
  return {
    options: windows.map(({ id, label }) => ({ id, label })),
    value: windowOf(windows, window).id,
    onChange: (id: string) => onWindow(windows.find((each) => each.id === id)?.range),
    words: windowWordsOf(fight, window),
    reset: window && { onPress: () => onWindow(undefined) },
  };
};

/** A list of what is on, and a toggle that turns one on or off. */
const useToggled = <T extends string>(initial: readonly T[]) => {
  const [on, setOn] = useState(initial);
  return {
    on,
    toggle: (each: T, isOn: boolean) =>
      setOn(isOn ? [...on, each] : on.filter((other) => other !== each)),
  };
};

type Toggled<T extends string> = ReturnType<typeof useToggled<T>>;

type TimelineContext = SampleRunSectionProps &
  Picks & { readonly kinds: Toggled<EventKind>; readonly groups: Toggled<Group> };

/** The timeline's lanes in the window, and how many rows its groups on show. */
const timelineOf = (fight: SimulationResult, context: TimelineContext) => {
  const { library, weapon, window, kinds, groups } = context;
  const lanes = lanesOf(fight, library, { weapon, window });
  return {
    count: rowsShown(lanes, groups.on),
    view: {
      fight,
      library,
      lanes,
      ...(window && { window }),
      onWindow: context.onWindow,
      shown: kinds.on,
      onToggleKind: kinds.toggle,
      groups: groups.on,
      onToggleGroup: groups.toggle,
    },
  };
};

/** The run's views, the window they share, the graphs as laid out, the timeline's groups, and the events shown. */
export const useSampleRunSection = (props: SampleRunSectionProps) => {
  const { fight, library, pick, storage } = props;
  const layout = useGraphs(storage);
  const picks = usePicks(fight);
  const kinds = useToggled<EventKind>(ALL_KINDS);
  const groups = useToggled<Group>(DEFAULT_GROUPS);
  const headingId = useId();
  if (fight === undefined) return { headingId, summary: undefined, body: undefined };
  const window = picks.window && { window: picks.window };
  return {
    headingId,
    summary: runSummaryOf(fight, pick),
    body: {
      window: windowBarOf(fight, picks),
      graphs: {
        count: shownOf(layout.graphs, availableOf(fight)).length,
        view: {
          fight,
          library,
          ...window,
          onWindow: picks.onWindow,
          graphs: layout.graphs,
          onGraphs: layout.change,
          shown: kinds.on,
          onToggleKind: kinds.toggle,
          ...(picks.picked !== undefined && { picked: picks.picked }),
          onPick: picks.onPick,
        },
      },
      timeline: timelineOf(fight, { ...props, ...picks, kinds, groups }),
    },
  };
};
