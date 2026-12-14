import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import type { AttackWords } from '@/format/attackWords';
import type { EventKind } from '@/graphs/events';
import { EventTable } from '@/graphs/EventTable/EventTable';
import type { Range } from '@/graphs/time';
import type { logOf } from '@/sample/eventLog';
import type { LogKind } from '@/sample/eventRows';
import { subhead } from '@/ui/Band.css';
import { Icon } from '@/ui/Icon/Icon';
import { ToggleButton } from '@/ui/ToggleButton/ToggleButton';
import { DamageText } from '@/damage/DamageText/DamageText';

import { list, toggles as togglesClass, view } from '../GraphsView/GraphsView.css';
import { RunOverview } from '../RunOverview/RunOverview';
import * as styles from './EventsView.css';
import { useEventsView } from './EventsView.hooks';

export type EventsViewProps = {
  readonly fight: SimulationResult;
  readonly library: Library;
  /** The weapon's words for its shots and pellets: a melee weapon's swings and hits (ABA-384). */
  readonly words: AttackWords;
  /** Every event in the window, and what its hits dealt. */
  readonly log: ReturnType<typeof logOf>;
  /** The stretch shown: the whole run where absent. */
  readonly window?: Range;
  readonly onWindow: (window: Range | undefined) => void;
  /** The kinds of event the overview marks. */
  readonly shown: readonly EventKind[];
  /** The kinds of row shown. */
  readonly kinds: readonly LogKind[];
  readonly onToggleKind: (kind: LogKind, isShown: boolean) => void;
};

type View = ReturnType<typeof useEventsView>;

/** A toggle for each kind of row, with how many the window has, and how many are shown. */
const Toggles = ({ toggles, words }: Pick<View, 'toggles' | 'words'>) => (
  <div className={togglesClass} role="group" aria-label="Events shown">
    <span className={subhead} aria-hidden>
      Show
    </span>
    <div className={list}>
      {toggles.map(({ id, label, count, ...toggle }) => (
        <ToggleButton key={id} size="xs" {...toggle}>
          <Icon name={toggle.isSelected ? 'check' : 'plus'} />
          {/* A space before the count, so its name reads "Shots 5". */}
          <DamageText>{`${label} `}</DamageText>
          <span className={styles.count}>{count}</span>
        </ToggleButton>
      ))}
      <span className={styles.words} aria-live="polite">
        {words}
      </span>
    </div>
  </div>
);

/**
 * The run's events in the window, in order: the whole run in small to pick the window, a toggle
 * for each kind, and a table of each event, what it did, the stacks it changed and its damage.
 */
export const EventsView = (props: EventsViewProps) => {
  const { overview, toggles, words, table } = useEventsView(props);
  return (
    <div className={view}>
      <RunOverview {...overview} />
      <Toggles toggles={toggles} words={words} />
      <EventTable {...table} />
    </div>
  );
};
