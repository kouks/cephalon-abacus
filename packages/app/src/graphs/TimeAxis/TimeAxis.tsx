import type { ReactNode } from 'react';

import { PlotFrame } from '../PlotFrame/PlotFrame';
import * as styles from './TimeAxis.css';
import { useTimeAxis } from './TimeAxis.hooks';

export type TimeAxisProps = {
  /** What its label column says: "0.2 s a bar". */
  readonly label?: ReactNode;
  /** Where the plot starts, if not at the run's start: a window's. */
  readonly start?: number;
  /** The fight's length in seconds, or the window's end. */
  readonly end: number;
  /** How many steps between its ticks. */
  readonly steps?: number;
};

/** The seconds under the graphs stacked above it, at the same places. */
export const TimeAxis = (props: TimeAxisProps) => {
  const { ticks } = useTimeAxis(props);
  return (
    <PlotFrame label={props.label} start={props.start ?? 0} end={props.end} size="axis">
      {ticks.map(({ label, style }) => (
        <span key={label} className={styles.tick} style={style}>
          {label}
        </span>
      ))}
    </PlotFrame>
  );
};
