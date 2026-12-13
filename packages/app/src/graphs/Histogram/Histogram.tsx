import { BarSeries } from '../BarSeries/BarSeries';
import { ShortNumber } from '../ShortNumber/ShortNumber';
import * as styles from './Histogram.css';
import { useHistogram } from './Histogram.hooks';

export type HistogramProps = {
  /** What the bars count: "Runs by DPS, best first". */
  readonly label: string;
  /** Each run's value, by its index: its time to kill, or its DPS. */
  readonly values: readonly number[];
  /** Seconds, the fewest best, or DPS, the most best: either way the best is on the left. */
  readonly unit: 'seconds' | 'dps';
  /** Each run's DPS, by the same index, named under a time's marks. */
  readonly dps?: readonly number[];
  /** How many even stretches from the best run to the worst. */
  readonly bins?: number;
  /** The run picked, by its index, its bar lit. */
  readonly selected?: number;
  /** What the run picked is called over its bar: "Run 57". */
  readonly selectedLabel?: string;
  readonly onSelect: (run: number) => void;
};

/**
 * The runs, the best first, each bar picking its median run: the best tenth's edge, the median and
 * the worst tenth's edge marked, with their numbers under them, and the run picked lit and named.
 */
export const Histogram = (props: HistogramProps) => {
  const { series, picked, marks, quantiles, isCrowded } = useHistogram(props);
  return (
    <div className={styles.histogram}>
      <div className={styles.over} aria-hidden>
        {picked !== undefined && (
          <span className={styles.picked} style={picked.style}>
            {picked.label}
          </span>
        )}
      </div>
      <div className={styles.plot}>
        <BarSeries {...series} />
        {marks.map(({ key, style }) => (
          <span key={key} className={styles.mark} style={style} aria-hidden />
        ))}
      </div>
      <dl className={styles.quantiles} data-crowded={isCrowded ? '' : undefined}>
        {quantiles.map(({ key, label, value, detail, style }) => (
          <div key={key} className={styles.quantile} style={style}>
            <dt className={styles.name}>{label}</dt>
            <dd className={styles.value}>
              <ShortNumber>{value}</ShortNumber>
            </dd>
            {detail !== undefined && (
              <dd className={styles.detail}>
                <ShortNumber>{detail}</ShortNumber>
              </dd>
            )}
          </div>
        ))}
      </dl>
    </div>
  );
};
