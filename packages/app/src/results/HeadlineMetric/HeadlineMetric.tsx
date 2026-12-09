import * as styles from './HeadlineMetric.css';
import { useHeadlineMetric } from './HeadlineMetric.hooks';

export type HeadlineMetricProps = {
  readonly label: string;
  /** Absent: not known yet, shown as a dash. */
  readonly value?: number;
  readonly unit: 'damage' | 'seconds';
  /** Where most Monte Carlo runs came out: p10 to p90. */
  readonly spread?: { readonly p10: number; readonly p90: number };
  /** In a comparison: the change against the baseline, a fraction, and the baseline's name. */
  readonly change?: { readonly by: number; readonly baseline: string };
  /** A line under the value: "98% kill". */
  readonly note?: string;
};

/** One number of a build's headline, as the game shows it, with its spread or its change. */
export const HeadlineMetric = (props: HeadlineMetricProps) => {
  const { value, spread, change } = useHeadlineMetric(props);
  return (
    <div className={styles.metric}>
      <dt className={styles.label}>{props.label}</dt>
      <dd className={styles.value}>
        {value}
        {spread !== undefined && <span className={styles.spread}>{spread}</span>}
      </dd>
      {change !== undefined && <dd className={styles.change}>{change}</dd>}
      {props.note !== undefined && <dd className={styles.note}>{props.note}</dd>}
    </div>
  );
};
