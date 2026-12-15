import * as styles from './LineSeries.css';
import { useLineSeries } from './LineSeries.hooks';

export type LineSeriesProps = {
  /** The line's values over time, at the moments they change. */
  readonly points: readonly { readonly t: number; readonly value: number }[];
  /** Where the plot starts, if not at the run's start: a window's. */
  readonly start?: number;
  /** The fight's length in seconds, or the window's end. */
  readonly end: number;
  /** Where the line stops, if before the end: where a build killed (ABA-414). */
  readonly until?: number;
  /** The value at the top of the plot. */
  readonly most: number;
  /** A theme colour. */
  readonly color: string;
  /** Dashed, so two lines on one plot differ by more than colour. */
  readonly isDashed?: boolean;
};

/**
 * A value over time across the plot: enemy health, armor, the Incarnon gauge. Drawn for the eye
 * alone; the graph's table says its numbers.
 */
export const LineSeries = (props: LineSeriesProps) => {
  const { points, style } = useLineSeries(props);
  return (
    <svg
      className={styles.svg}
      viewBox="0 0 1000 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        className={props.isDashed ? styles.dashed : styles.line}
        points={points}
        style={style}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
};
