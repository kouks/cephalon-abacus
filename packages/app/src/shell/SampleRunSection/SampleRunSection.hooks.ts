import { createElement, useId, useState } from 'react';

import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { EVENT_KINDS, type EventKind } from '@/graphs/events';
import type { Range } from '@/graphs/time';
import { availableOf } from '@/sample/available';
import { shownOf } from '@/sample/controls';
import type { Graph } from '@/sample/layout';
import type { Picked } from '@/sample/picks';
import { type Against, browserStorage, loadGraphs, saveGraphs } from '@/sample/stored';
import { enemiesOf } from '@/sample/enemies';
import { DEFAULT_LOG_KINDS } from '@/sample/eventLog';
import type { LogKind } from '@/sample/eventRows';
import { DEFAULT_GROUPS, type Group } from '@/sample/timelineLanes';
import { eventLogOf, timelineOf } from '@/sample/views';
import { windowOf, windowsOf, windowWordsOf } from '@/sample/windows';
import { runSummaryOf } from '@/sample/words';
import { RoleMark } from '@/target/RoleMark/RoleMark';
import { defined } from '@/ui/props';

import type { SampleRunSectionProps } from './SampleRunSection';

const ALL_KINDS = Object.keys(EVENT_KINDS) as EventKind[];

/** The graphs of a fight against one enemy, or of one against a group, kept in the browser as they change. */
const useGraphs = (storage: SampleRunSectionProps['storage'], against: Against) => {
  const kept = storage ?? browserStorage();
  const [graphs, setGraphs] = useState(() => ({
    one: loadGraphs(kept),
    group: loadGraphs(kept, 'group'),
  }));
  return {
    graphs: graphs[against],
    change: (next: readonly Graph[]) => {
      setGraphs({ ...graphs, [against]: next });
      saveGraphs(kept, next, against);
    },
  };
};

/** The window, the bar and shot picked, and the enemy whose statuses are pinned, kept for the run they were picked on: another run starts without. */
type ForRun<T> = { readonly fight: SimulationResult | undefined; readonly value: T | undefined };

const usePicks = (fight: SimulationResult | undefined) => {
  const [window, setWindow] = useState<ForRun<Range>>({ fight, value: undefined });
  const [picked, setPicked] = useState<ForRun<Picked>>({ fight, value: undefined });
  const [pinned, setPinned] = useState<ForRun<number>>({ fight, value: undefined });
  return {
    window: window.fight === fight ? window.value : undefined,
    picked: picked.fight === fight ? picked.value : undefined,
    pinned: pinned.fight === fight ? pinned.value : undefined,
    onWindow: (value: Range | undefined) => setWindow({ fight, value }),
    onPick: (value: Picked | undefined) => setPicked({ fight, value }),
    onPin: (value: number | undefined) => setPinned({ fight, value }),
  };
};

type Picks = ReturnType<typeof usePicks>;

/** The window's Select, its numbers, and what goes back to the whole run. */
const windowBarOf = (fight: SimulationResult, library: Library, { window, onWindow }: Picks) => {
  const windows = windowsOf(fight, library, window);
  return {
    options: windows.map(({ id, label, section, detail, foe }) => ({
      ...{ id, label },
      ...defined({ section, detail, icon: foe && createElement(RoleMark, foe) }),
    })),
    value: windowOf(windows, window).id,
    onChange: (id: string) => onWindow(windows.find((each) => each.id === id)?.range),
    words: windowWordsOf(fight, window),
    reset: window && { onPress: () => onWindow(undefined) },
  };
};

/** A group's enemies as the run left them. In expected value there is one layout, so it isn't a run's own. */
const enemiesViewOf = (
  { library, title, pick }: SampleRunSectionProps,
  fight: SimulationResult,
  { window }: Picks,
) => {
  const enemies = enemiesOf(fight, library);
  return (
    enemies && {
      count: enemies.rows.length,
      view: { enemies, hasWindow: window !== undefined, ...(pick !== undefined && { run: title }) },
    }
  );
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

/** The run's views, the window they share, the graphs as laid out, the timeline's groups, and the events shown. */
export const useSampleRunSection = (props: SampleRunSectionProps) => {
  const { fight, library, pick, storage } = props;
  const layout = useGraphs(storage, fight?.timeline.group === undefined ? 'one' : 'group');
  const picks = usePicks(fight);
  const marked = useToggled<EventKind>(ALL_KINDS);
  const groups = useToggled<Group>(DEFAULT_GROUPS);
  const kinds = useToggled<LogKind>(DEFAULT_LOG_KINDS);
  const headingId = useId();
  if (fight === undefined) return { headingId, summary: undefined, body: undefined };
  const window = picks.window && { window: picks.window };
  return {
    headingId,
    summary: runSummaryOf(fight, pick),
    body: {
      window: windowBarOf(fight, library, picks),
      graphs: {
        count: shownOf(layout.graphs, availableOf(fight)).length,
        view: {
          fight,
          library,
          words: props.words,
          ...window,
          onWindow: picks.onWindow,
          graphs: layout.graphs,
          onGraphs: layout.change,
          shown: marked.on,
          onToggleKind: marked.toggle,
          ...(picks.picked !== undefined && { picked: picks.picked }),
          onPick: picks.onPick,
        },
      },
      timeline: timelineOf({ ...props, fight, ...picks, marked, groups }),
      events: eventLogOf({ ...props, fight, ...picks, marked, kinds }),
      enemies: enemiesViewOf(props, fight, picks),
    },
  };
};
