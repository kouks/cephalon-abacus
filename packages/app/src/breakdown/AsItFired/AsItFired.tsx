import { ShortNumber } from '@/graphs/ShortNumber/ShortNumber';

import type { buffsOf, firedRows } from '../shot';
import * as styles from './AsItFired.css';

export type AsItFiredProps = {
  /** The enemy as the shot met it, and the hooks that changed the shot. */
  readonly fired: ReturnType<typeof firedRows>;
  /** The build's switches as the shot fired, those met first. */
  readonly buffs: ReturnType<typeof buffsOf>;
};

/** The enemy and the buffs as the shot fired. */
export const AsItFired = ({ fired, buffs }: AsItFiredProps) => (
  <>
    <dl className={styles.fired}>
      {fired.map(({ term, value }) => (
        <div key={term} className={styles.term}>
          <dt>{term}</dt>
          <dd>
            <ShortNumber>{value}</ShortNumber>
          </dd>
        </div>
      ))}
    </dl>
    {buffs.length > 0 && (
      <ul className={styles.chips} aria-label="Buffs as it fired">
        {buffs.map(({ name, stacks, isMet }) => (
          <li key={name} className={isMet ? styles.met : styles.chip}>
            {name} <span className={styles.stacks}>{stacks}</span>
          </li>
        ))}
      </ul>
    )}
  </>
);
