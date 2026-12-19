import { subhead } from '@/ui/Band.css';
import { Menu } from '@/ui/Menu/Menu';

import type { EventKind, FightEvent, Kill } from '../events';
import { KillMarks } from '../KillMarks/KillMarks';
import { PlotFrame } from '../PlotFrame/PlotFrame';
import * as styles from './EventStrip.css';
import { useEventStrip } from './EventStrip.hooks';

export type EventStripProps = {
  readonly events: readonly FightEvent[];
  /** A group's kills, each marked by its role. Absent: the fight has one enemy. */
  readonly kills?: readonly Kill[];
  /** Where the lane starts, if not at the run's start: a window's. */
  readonly start?: number;
  /** The fight's length in seconds, or the window's end. */
  readonly end: number;
  /** The kinds shown, here and as lines and bands through every graph. */
  readonly shown: readonly EventKind[];
  readonly onToggle: (kind: EventKind, isShown: boolean) => void;
};

/**
 * The run's events in a lane over the graphs: a stretch (a reload, the Incarnon form) a band with
 * its name and length, a moment its glyph, a group's kills its enemies' marks. Its menu shows or
 * hides each kind that happened.
 */
export const EventStrip = (props: EventStripProps) => {
  const { summary, menu, markers, kills } = useEventStrip(props);
  return (
    <PlotFrame
      label={
        <div className={styles.head}>
          <span className={subhead}>Events</span>
          <span className={styles.summary}>{summary}</span>
          <Menu {...menu} />
        </div>
      }
      size={kills === undefined ? 'strip' : 'strips'}
      start={props.start ?? 0}
      end={props.end}
    >
      <div className={kills === undefined ? styles.line : styles.upper}>
        {markers.map(({ id, glyph, title, text, isBand, style }) => (
          <span
            key={id}
            className={isBand ? styles.band : styles.marker}
            style={style}
            title={title}
            aria-hidden="true"
          >
            {isBand ? text : glyph}
          </span>
        ))}
      </div>
      {kills !== undefined && (
        <div className={styles.lower}>
          <KillMarks {...kills} />
        </div>
      )}
    </PlotFrame>
  );
};
