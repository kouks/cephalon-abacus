import type { ShardColour } from '@abacus/data/schema/shard';

import * as gem from '../ShardCard/ShardCard.css';
import * as styles from './ShardGem.css';

export type ShardGemProps = {
  readonly colour: ShardColour;
  readonly isTauforged: boolean;
};

/**
 * A shard's small gem, for a list's row or a field (ABA-555): ShardCard's crystal at 16px wide, its
 * lit and shaded facets and its edge, a Tauforged one half as tall again with its line inside. Our
 * own drawing.
 */
export const ShardGem = ({ colour, isTauforged }: ShardGemProps) => {
  const foot = String(isTauforged ? 25 : 17);
  return (
    <span className={styles.box}>
      <svg
        width={12}
        height={isTauforged ? 26 : 18}
        viewBox={`0 0 12 ${isTauforged ? '26' : '18'}`}
        aria-hidden="true"
      >
        <path d={`M6 1L1 7 6 ${foot}z`} className={gem.lit[colour]} />
        <path d={`M6 1L11 7 6 ${foot}z`} className={gem.shade[colour]} />
        <path
          d={`M6 1L11 7 6 ${foot} 1 7z`}
          fill="none"
          className={gem.edge[colour]}
          strokeWidth={1.25}
          strokeLinejoin="round"
        />
        {isTauforged && (
          <path
            d="M6 5.5L8.2 9 6 20 3.8 9z"
            fill="none"
            className={gem.inner[colour]}
            strokeWidth={1}
          />
        )}
      </svg>
    </span>
  );
};
