import { Button } from 'react-aria-components';

import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { EnemyStats } from '@abacus/engine';

import { DamageText } from '@/damage/DamageText/DamageText';
import { Checkbox } from '@/ui/Checkbox/Checkbox';
import { Icon } from '@/ui/Icon/Icon';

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
 * The target, which is the button that changes it, its Steel Path checkbox and what is on it, in a
 * line, then its stats at its level, each a label over its value. The aim and distance are the
 * fight conditions', where they are set.
 */
export const TargetSummary = (props: TargetSummaryProps) => {
  const { target, changeLabel, isSteelPath, handleSteelPathChange, onEnemy, stats } =
    useTargetSummary(props);
  return (
    <div className={styles.summary}>
      <div className={styles.text}>
        <h2 className={styles.target}>
          <Button className={styles.change} aria-label={changeLabel} onPress={props.onChange}>
            {target}
            <Icon name="chevronDown" />
          </Button>
        </h2>
        <Checkbox label="Steel Path" isSelected={isSteelPath} onChange={handleSteelPathChange} />
        {onEnemy !== '' && (
          <span className={styles.effort}>
            <DamageText>{onEnemy}</DamageText>
          </span>
        )}
      </div>
      {stats.length > 0 && (
        <dl className={styles.stats} aria-label="The enemy at its level">
          {stats.map((stat) => (
            <div key={stat.label} className={styles.stat}>
              <dt className={styles.label}>{stat.label}</dt>
              <dd className={stat.isEffective === true ? styles.effective : styles.value}>
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
};
