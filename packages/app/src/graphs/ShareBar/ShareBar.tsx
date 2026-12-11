import { GraphTable } from '../GraphTable/GraphTable';
import type { Share } from '../series';
import * as styles from './ShareBar.css';
import { useShareBar } from './ShareBar.hooks';

export type ShareBarProps = {
  /** What is shared: "Damage by source". */
  readonly label: string;
  /** What each part is, a table's first column: "Source". */
  readonly column: string;
  /**
   * What each part's value is, its column in a table of them: "Damage". Absent: no table, as the
   * legend has every share.
   */
  readonly valueColumn?: string;
  readonly shares: readonly Share[];
};

/** Parts of a whole in one bar, a legend that names each with its share, and a table of their values. */
export const ShareBar = (props: ShareBarProps) => {
  const { segments, legend, table } = useShareBar(props);
  return (
    <div className={styles.shareBar}>
      <div className={styles.bar} aria-hidden>
        {segments.map(({ id, className, style }) => (
          <span key={id} className={className} style={style} />
        ))}
      </div>
      <ul className={styles.legend} aria-label={props.label}>
        {legend.map(({ id, label, share, className, style }) => (
          <li key={id} className={styles.item}>
            <span className={className} style={style} />
            <span className={styles.name}>{label}</span>
            <span className={styles.share}>{share}</span>
          </li>
        ))}
      </ul>
      {table !== undefined && <GraphTable {...table} />}
    </div>
  );
};
