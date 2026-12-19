import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import type { AttackWords } from '@/format/attackWords';
import type { EventKind } from '@/graphs/events';
import type { Range } from '@/graphs/time';

import { logOf } from './eventLog';
import type { LogKind } from './eventRows';
import { type Group, lanesOf, rowsShown } from './timelineLanes';

/** What is on, and a toggle that turns one on or off. */
export type Toggled<T> = {
  readonly on: readonly T[];
  readonly toggle: (each: T, isOn: boolean) => void;
};

/** What every view of the run shares: the run, the window, and the kinds of event marked. */
type Shared = {
  readonly fight: SimulationResult;
  readonly library: Library;
  /** The weapon's words for its shots and pellets: a melee weapon's swings and hits (ABA-384). */
  readonly words: AttackWords;
  readonly window: Range | undefined;
  readonly onWindow: (window: Range | undefined) => void;
  readonly marked: Toggled<EventKind>;
};

const sharedOf = ({ fight, library, words, window, onWindow, marked }: Shared) => ({
  fight,
  library,
  words,
  ...(window && { window }),
  onWindow,
  shown: marked.on,
});

/** The timeline's lanes in the window, and how many rows its groups on show. */
export const timelineOf = (
  context: Shared & {
    readonly weapon: string;
    readonly groups: Toggled<Group>;
    readonly pinned: number | undefined;
    readonly onPin: (enemy: number | undefined) => void;
  },
) => {
  const { fight, library, words, weapon, window, pinned, marked, groups } = context;
  const lanes = lanesOf(fight, library, { weapon, window, words, pinned });
  return {
    count: rowsShown(lanes, groups.on),
    view: {
      ...sharedOf(context),
      lanes,
      onToggleKind: marked.toggle,
      groups: groups.on,
      onToggleGroup: groups.toggle,
      onPin: context.onPin,
    },
  };
};

/** Every event in the window, and how many of the kinds on there are. */
export const eventLogOf = (context: Shared & { readonly kinds: Toggled<LogKind> }) => {
  const { fight, library, words, window, kinds } = context;
  const log = logOf({ fight, library, words }, window);
  return {
    count: log.rows.filter((row) => kinds.on.includes(row.kind)).length,
    view: { ...sharedOf(context), log, kinds: kinds.on, onToggleKind: kinds.toggle },
  };
};
