import { useId, useState } from 'react';

import type { SimulationResult } from '@abacus/engine';

import { EVENT_KINDS, type EventKind, marksOf } from '@/graphs/events';
import type { Range } from '@/graphs/time';
import { availableOf } from '@/sample/available';
import { shownOf } from '@/sample/controls';
import { eventsOf } from '@/sample/events';
import type { Graph } from '@/sample/layout';
import type { Picked } from '@/sample/picks';
import { rowsOf } from '@/sample/rows';
import { browserStorage, loadGraphs, saveGraphs } from '@/sample/stored';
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

/** The run's views, the window they share, the graphs as laid out, and the events shown. */
export const useSampleRunSection = ({ fight, library, pick, storage }: SampleRunSectionProps) => {
  const layout = useGraphs(storage);
  const picks = usePicks(fight);
  const [kinds, setKinds] = useState<readonly EventKind[]>(ALL_KINDS);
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
          shown: kinds,
          onToggleKind: (kind: EventKind, isShown: boolean) =>
            setKinds(isShown ? [...kinds, kind] : kinds.filter((each) => each !== kind)),
          ...(picks.picked !== undefined && { picked: picks.picked }),
          onPick: picks.onPick,
        },
      },
      timeline: {
        rows: rowsOf(fight, ['buffs', 'debuffs'], library),
        lasted: fight.lasted,
        ...window,
        marks: marksOf(eventsOf(fight), kinds),
      },
    },
  };
};
