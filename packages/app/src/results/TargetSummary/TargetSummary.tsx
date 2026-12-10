import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { EnemyStats } from '@abacus/engine';

import { DamageText } from '@/damage/DamageText/DamageText';
import { Button } from '@/ui/Button/Button';
import { Checkbox } from '@/ui/Checkbox/Checkbox';

import * as styles from './TargetSummary.css';
import { useTargetSummary } from './TargetSummary.hooks';

export type TargetSummaryProps = {
  readonly scenario: Scenario;
  /** Where the enemy's and statuses' names come from. */
  readonly library: Library;
  /** The enemy at its level, from the engine. Absent: not evaluated yet, or no single enemy. */
  readonly enemy?: EnemyStats;
  /** What kills it from full, through its armor and damage reduction, from the engine. */
  readonly effectiveHealth?: number;
  readonly onChange: () => void;
  /** The scenario with Steel Path turned on or off. */
  readonly onTargetChange: (scenario: Scenario) => void;
};

/**
 * The target, its Steel Path checkbox and how the build fights it, in a line, its stats at its level
 * under it, and a button to change them.
 */
export const TargetSummary = (props: TargetSummaryProps) => {
  const { target, isSteelPath, handleSteelPathChange, effort, stats } = useTargetSummary(props);
  return (
    <div className={styles.summary}>
      <div className={styles.lines}>
        <div className={styles.text}>
          <span className={styles.target}>{target}</span>
          <Checkbox label="Steel Path" isSelected={isSteelPath} onChange={handleSteelPathChange} />
          <span className={styles.effort}>
            <DamageText>{effort}</DamageText>
          </span>
        </div>
        {stats !== '' && <p className={styles.stats}>{stats}</p>}
      </div>
      <Button variant="secondary" onPress={props.onChange}>
        Change target
      </Button>
    </div>
  );
};
