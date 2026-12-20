import type { Module } from '@abacus/data/schema/module';
import type { ReactNode } from 'react';

import type { ArcaneMark } from '../arcaneGives';
import * as styles from './ArcaneHexagon.css';
import { useArcaneHexagon } from './ArcaneHexagon.hooks';

export type ArcaneHexagonProps = {
  /** The arcane in it. Absent: an empty slot's, dashed. */
  readonly mod?: Module;
  /** Absent: its max rank. */
  readonly rank?: number;
  /** What an empty one holds: a plus. */
  readonly children?: ReactNode;
};

const HEXAGON = 'M28 1 54.8 16.5v31L28 63 1.2 47.5v-31z';

/** Our own drawings, from the design on the canvas (ABA-237): a burst, a spark, chevrons, two strokes. */
const MARKS: Readonly<Record<ArcaneMark, string>> = {
  damage:
    'M12 2.5v4.5M12 17v4.5M2.5 12H7M17 12h4.5M5.3 5.3l3 3M15.7 15.7l3 3M5.3 18.7l3-3M15.7 8.3l3-3',
  crit: 'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z',
  speed: 'M3.5 6l6 6-6 6M10 6l6 6-6 6M16.5 6l6 6-6 6',
  extra: 'M6 20.5L12.5 3.5M12.5 20.5L19 3.5',
};

const Empty = ({ children }: { readonly children: ReactNode }) => (
  <span className={styles.empty}>
    <svg className={styles.shape} viewBox="0 0 56 64" aria-hidden="true">
      <path d={HEXAGON} />
    </svg>
    <span className={styles.inside}>{children}</span>
  </span>
);

const Filled = ({ mod, rank }: { readonly mod: Module; readonly rank: number | undefined }) => {
  const { material, mark, amount, label } = useArcaneHexagon(mod, rank);
  return (
    <span className={styles.filled[material]} role="img" aria-label={label}>
      <svg className={styles.shape} viewBox="0 0 56 64" aria-hidden="true">
        <path d={HEXAGON} />
      </svg>
      <span className={styles.inside}>
        <svg
          className={amount === undefined ? styles.markAlone : styles.mark}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d={MARKS[mark]} />
          {mark === 'damage' && (
            <path className={styles.core} d="M12 9.3l2.7 2.7-2.7 2.7L9.3 12z" />
          )}
        </svg>
        {amount !== undefined && <span className={styles.amount}>{amount}</span>}
      </span>
    </span>
  );
};

/**
 * An arcane's hexagon (ABA-237): what it gives, a mark of the stat over its amount at full stacks,
 * with its rarity on the rim; or an empty slot's, dashed, of the same size.
 */
export const ArcaneHexagon = ({ mod, rank, children }: ArcaneHexagonProps) =>
  mod === undefined ? <Empty>{children}</Empty> : <Filled mod={mod} rank={rank} />;
