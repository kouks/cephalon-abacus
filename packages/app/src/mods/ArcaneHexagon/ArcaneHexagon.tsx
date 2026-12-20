import type { Module } from '@abacus/data/schema/module';
import type { ReactNode } from 'react';

import { GivesMark } from '../GivesMark/GivesMark';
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
        <GivesMark
          mark={mark}
          {...(amount === undefined
            ? { size: 24, strokeWidth: 1.75 }
            : { size: 16, strokeWidth: 2.25 })}
        />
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
