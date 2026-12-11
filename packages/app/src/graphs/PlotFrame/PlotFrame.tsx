import type { ReactNode } from 'react';

import type { Mark } from '../events';
import * as styles from './PlotFrame.css';
import { usePlotFrame } from './PlotFrame.hooks';

export type PlotFrameProps = {
  /** The label column: a graph's scale, a row's name. */
  readonly label?: ReactNode;
  /** The value column: what the line's scale ends at, a row's uptime. */
  readonly side?: ReactNode;
  readonly size?: styles.Size;
  /** Where the plot starts, in seconds, if not at the run's start: a window's. */
  readonly start?: number;
  /** The fight's length in seconds, or the window's end: the right edge of the plot. */
  readonly end: number;
  /** The events shown, a line or a band through the plot. */
  readonly marks?: readonly Mark[];
  readonly children?: ReactNode;
};

/**
 * One graph's row: its label, the plot and its value, the same widths in every graph, so graphs
 * stacked under each other share one time axis.
 */
export const PlotFrame = (props: PlotFrameProps) => {
  const { marks } = usePlotFrame(props);
  return (
    <div className={styles.frame}>
      <div className={styles.label}>{props.label}</div>
      <div className={styles.plot[props.size ?? 'tall']}>
        {marks.map(({ id, className, style }) => (
          <span key={id} className={className} style={style} aria-hidden="true" />
        ))}
        {props.children}
      </div>
      <div className={styles.side}>{props.side}</div>
    </div>
  );
};
