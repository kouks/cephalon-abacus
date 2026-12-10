import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import { DamageText } from '@/damage/DamageText/DamageText';
import { Button } from '@/ui/Button/Button';
import { ToggleButton } from '@/ui/ToggleButton/ToggleButton';

import * as styles from './TargetSummary.css';
import { useTargetSummary } from './TargetSummary.hooks';

export type TargetSummaryProps = {
  readonly scenario: Scenario;
  /** Where the enemy's and statuses' names come from. */
  readonly library: Library;
  readonly onChange: () => void;
  /** The scenario with Steel Path turned on or off. */
  readonly onTargetChange: (scenario: Scenario) => void;
};

/** The target, its Steel Path toggle and how the build fights it, in a line, with a button to change them. */
export const TargetSummary = (props: TargetSummaryProps) => {
  const { target, isSteelPath, handleSteelPathChange, effort } = useTargetSummary(props);
  return (
    <div className={styles.summary}>
      <div className={styles.text}>
        <span className={styles.target}>{target}</span>
        <ToggleButton isSelected={isSteelPath} onChange={handleSteelPathChange}>
          Steel Path
        </ToggleButton>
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
