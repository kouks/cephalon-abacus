import { FoeName, type FoeNameProps } from '@/target/FoeName/FoeName';
import { RoleMark } from '@/target/RoleMark/RoleMark';

import type { Mark } from '../events';
import { PlotFrame } from '../PlotFrame/PlotFrame';
import * as styles from './EnemyLane.css';
import { useEnemyLane } from './EnemyLane.hooks';

export type EnemyLaneProps = FoeNameProps & {
  /** Absent: it lived until the run ended. */
  readonly diedAt?: number;
  /** When the run ended. */
  readonly lasted: number;
  /** Each stretch it was the target for. */
  readonly stretches: readonly { readonly t: number; readonly until: number }[];
  readonly start?: number;
  readonly end: number;
  readonly marks?: readonly Mark[];
};

/**
 * One enemy of a battle group over time: a line while it lives, a bar while it is the target, and
 * its mark where it dies.
 */
export const EnemyLane = (props: EnemyLaneProps) => {
  const { name, mark, frame, summary, life, bars, death } = useEnemyLane(props);
  return (
    <PlotFrame label={<FoeName name={name} {...mark} />} size="enemy" {...frame}>
      <div role="img" aria-label={summary} className={styles.lane}>
        {life && <span className={styles.life} style={life} />}
        {bars.map(({ id, style }) => (
          <span key={id} className={styles.bar} style={style} />
        ))}
        {death && (
          <span className={styles.death} style={death}>
            <RoleMark {...mark} />
          </span>
        )}
      </div>
    </PlotFrame>
  );
};
