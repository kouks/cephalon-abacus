import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import type { AttackWords } from '@/format/attackWords';
import type { EventKind } from '@/graphs/events';
import { EventStrip } from '@/graphs/EventStrip/EventStrip';
import type { Range } from '@/graphs/time';
import { TimeAxis } from '@/graphs/TimeAxis/TimeAxis';
import { TimeCursor } from '@/graphs/TimeCursor/TimeCursor';
import type { Group, lanesOf } from '@/sample/timelineLanes';
import { subhead } from '@/ui/Band.css';
import { Icon } from '@/ui/Icon/Icon';
import { ToggleButton } from '@/ui/ToggleButton/ToggleButton';

import { RunOverview } from '../RunOverview/RunOverview';
import { TimelineLanes } from '../TimelineLanes/TimelineLanes';
import { list, note, toggles as togglesClass, view } from '../GraphsView/GraphsView.css';
import * as styles from './TimelineView.css';
import { useTimelineView } from './TimelineView.hooks';

export type TimelineViewProps = {
  readonly fight: SimulationResult;
  readonly library: Library;
  /** The weapon's words for its shots and pellets: a melee weapon's swings and hits (ABA-384). */
  readonly words: AttackWords;
  /** Every group's lanes, in the window. */
  readonly lanes: ReturnType<typeof lanesOf>;
  /** The stretch shown: the whole run where absent. */
  readonly window?: Range;
  readonly onWindow: (window: Range | undefined) => void;
  /** The kinds of event shown, in the lane and through every row. */
  readonly shown: readonly EventKind[];
  readonly onToggleKind: (kind: EventKind, isShown: boolean) => void;
  /** The groups of rows on. */
  readonly groups: readonly Group[];
  readonly onToggleGroup: (group: Group, isOn: boolean) => void;
  /** Shows the statuses of one enemy of a battle group, or of whoever is the target. */
  readonly onPin?: (enemy: number | undefined) => void;
};

type View = ReturnType<typeof useTimelineView>;

/** A toggle for each group of rows, with how many it has, off and saying why where it has none. */
const Toggles = ({ toggles }: Pick<View, 'toggles'>) => (
  <div className={togglesClass} role="group" aria-label="Rows shown">
    <span className={subhead} aria-hidden>
      Rows
    </span>
    <div className={list}>
      {toggles.map(({ id, label, count, ...toggle }) => (
        <ToggleButton key={id} size="xs" {...toggle}>
          <Icon name={toggle.isSelected ? 'check' : 'plus'} />
          {/* A space before the count, so its name reads "Buffs 2". */}
          {count === undefined ? label : `${label} `}
          {count !== undefined && <span className={styles.count}>{count}</span>}
        </ToggleButton>
      ))}
    </div>
  </div>
);

/**
 * The run as rows on one time axis: the whole run in small to pick a window, the groups of rows to
 * turn on, the events lane, the weapon, its buffs, the statuses on the enemy and its layers in the
 * window, a cursor reading every row at a moment, and the axis.
 */
export const TimelineView = (props: TimelineViewProps) => {
  const { overview, toggles, lane, cursor, lanes, axis } = useTimelineView(props);
  return (
    <div className={view}>
      <RunOverview {...overview} />
      <Toggles toggles={toggles} />
      <EventStrip {...lane} />
      {cursor === undefined ? (
        <p className={note}>No rows: turn a group on.</p>
      ) : (
        <TimeCursor {...cursor}>
          <TimelineLanes {...lanes} />
        </TimeCursor>
      )}
      <TimeAxis {...axis} />
    </div>
  );
};
