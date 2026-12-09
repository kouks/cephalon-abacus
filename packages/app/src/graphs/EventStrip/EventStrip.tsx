import { ToggleButton } from '@/ui/ToggleButton/ToggleButton';

import type { EventKind, FightEvent } from '../events';
import { PlotFrame } from '../PlotFrame/PlotFrame';
import * as styles from './EventStrip.css';
import { useEventStrip } from './EventStrip.hooks';

export type EventStripProps = {
  readonly events: readonly FightEvent[];
  /** The fight's length in seconds. */
  readonly end: number;
  /** The kinds shown, here and as lines through every graph. */
  readonly shown: readonly EventKind[];
  readonly onToggle: (kind: EventKind, isShown: boolean) => void;
};

/** A toggle for each kind of event, and a strip of their markers above the graphs. */
export const EventStrip = (props: EventStripProps) => {
  const { toggles, markers } = useEventStrip(props);
  return (
    <div className={styles.strip}>
      <div className={styles.toggles} role="group" aria-label="Events shown">
        {toggles.map(({ kind, glyph, name, isSelected, onChange }) => (
          <ToggleButton key={kind} isSelected={isSelected} onChange={onChange}>
            <span aria-hidden="true">{glyph}</span> {name}
          </ToggleButton>
        ))}
      </div>
      <PlotFrame label="Events" size="strip" end={props.end}>
        {markers.map(({ id, glyph, title, isBand, style }) => (
          <span
            key={id}
            className={isBand ? styles.band : styles.marker}
            style={style}
            title={title}
            aria-hidden="true"
          >
            {glyph}
          </span>
        ))}
      </PlotFrame>
    </div>
  );
};
