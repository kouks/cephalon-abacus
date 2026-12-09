import type { Scenario } from '@abacus/data/schema/scenario';

import { Button } from '@/ui/Button/Button';
import { NumberField } from '@/ui/NumberField/NumberField';
import { Progress } from '@/ui/Progress/Progress';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';

import * as styles from './RunControls.css';
import { useRunControls } from './RunControls.hooks';

export type RunControlsProps = {
  readonly scenario: Scenario;
  readonly onChange: (scenario: Scenario) => void;
  /** Runs the fight again as it is. */
  readonly onRerun: () => void;
  /** How many Monte Carlo runs are done; absent before the first. */
  readonly done?: number;
};

/** How the fight runs: expected value or Monte Carlo, its runs and seed, and how far it has got. */
export const RunControls = (props: RunControlsProps) => {
  const { strategy, runs, seed, rerun, progress } = useRunControls(props);
  return (
    <div className={styles.controls}>
      <SegmentedControl {...strategy} />
      <NumberField {...runs} />
      <NumberField {...seed} />
      <Button variant="secondary" onPress={props.onRerun} {...rerun}>
        Run again
      </Button>
      {progress !== undefined && (
        <div className={styles.progress}>
          <Progress {...progress} />
        </div>
      )}
    </div>
  );
};
