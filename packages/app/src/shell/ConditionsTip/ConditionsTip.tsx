import { subhead } from '@/ui/Band.css';

import type { TipRow } from '../conditionsRows';
import * as styles from './ConditionsTip.css';

export type ConditionsTipProps = {
  /** The tab's name, over its rows. */
  readonly label: string;
  readonly rows: readonly TipRow[];
};

/** What a band cell's tooltip says: every item of its tab in full, what sets it off, and its state. */
export const ConditionsTip = ({ label, rows }: ConditionsTipProps) => (
  <>
    <span className={subhead}>{label}</span>
    <ul className={styles.rows}>
      {rows.map(({ name, detail, state }) => (
        <li key={`${name} ${detail ?? ''}`} className={styles.row}>
          <span className={styles.name}>
            {name}
            {detail !== undefined && <span className={styles.detail}> {detail}</span>}
          </span>
          {state !== undefined && <span className={styles.state}>{state}</span>}
        </li>
      ))}
    </ul>
  </>
);
