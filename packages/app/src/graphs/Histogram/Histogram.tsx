import { BarSeries } from '../BarSeries/BarSeries';
import { GraphTable } from '../GraphTable/GraphTable';
import * as styles from './Histogram.css';
import { useHistogram } from './Histogram.hooks';

export type HistogramProps = {
  /** What the bars count: "Runs by time to kill". */
  readonly label: string;
  /** Each run's time to kill, by its index: the runs that killed. */
  readonly times: readonly number[];
  /** How many even stretches from the fastest run to the slowest. */
  readonly bins?: number;
  /** The run picked, by its index. */
  readonly selected?: number;
  readonly onSelect: (run: number) => void;
};

/**
 * The runs by time to kill, each bar picking its median run, with the p10, median and p90 marked
 * and their numbers under it, and the bars as a table.
 */
export const Histogram = (props: HistogramProps) => {
  const { series, marks, quantiles, table } = useHistogram(props);
  return (
    <div className={styles.histogram}>
      <div className={styles.plot}>
        <BarSeries {...series} />
        {marks.map(({ key, className, style }) => (
          <span key={key} className={className} style={style} aria-hidden />
        ))}
      </div>
      <dl className={styles.quantiles}>
        {quantiles.map(({ key, value }) => (
          <div key={key} className={styles.quantile}>
            <dt>{key}</dt>
            <dd className={styles.value}>{value}</dd>
          </div>
        ))}
      </dl>
      <GraphTable {...table} />
    </div>
  );
};
