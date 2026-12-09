import { PlotFrame } from '../PlotFrame/PlotFrame';
import * as styles from './TimeAxis.css';
import { useTimeAxis } from './TimeAxis.hooks';

export type TimeAxisProps = {
  /** The fight's length in seconds. */
  readonly end: number;
  /** How many steps between its ticks. */
  readonly steps?: number;
};

/** The seconds under the graphs stacked above it, at the same places. */
export const TimeAxis = (props: TimeAxisProps) => {
  const { ticks } = useTimeAxis(props);
  return (
    <PlotFrame end={props.end} size="axis">
      {ticks.map(({ label, style }) => (
        <span key={label} className={styles.tick} style={style}>
          {label}
        </span>
      ))}
    </PlotFrame>
  );
};
