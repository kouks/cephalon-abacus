import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import { DamageText } from '@/damage/DamageText/DamageText';
import { Button } from '@/ui/Button/Button';

import * as styles from './TargetSummary.css';
import { useTargetSummary } from './TargetSummary.hooks';

export type TargetSummaryProps = {
  readonly scenario: Scenario;
  /** Where the enemy's and statuses' names come from. */
  readonly library: Library;
  readonly onChange: () => void;
};

/** The target and how the build fights it, in a line, with a button to change them. */
export const TargetSummary = (props: TargetSummaryProps) => {
  const { target, effort } = useTargetSummary(props);
  return (
    <div className={styles.summary}>
      <div className={styles.text}>
        <span className={styles.target}>{target}</span>
        <span className={styles.effort}>
          <DamageText>{effort}</DamageText>
        </span>
      </div>
      <Button variant="secondary" onPress={props.onChange}>
        Change target
      </Button>
    </div>
  );
};
