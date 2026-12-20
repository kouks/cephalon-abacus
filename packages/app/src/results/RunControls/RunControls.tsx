import type { Scenario } from '@abacus/data/schema/scenario';

import { Button } from '@/ui/Button/Button';
import { NumberField } from '@/ui/NumberField/NumberField';
import { Progress } from '@/ui/Progress/Progress';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';
import { warningTag } from '@/ui/Tag.css';

import type { FightProgress } from '../fightProgress';

import * as styles from './RunControls.css';
import { useRunControls } from './RunControls.hooks';

export type RunControlsProps = {
  readonly scenario: Scenario;
  readonly onChange: (scenario: Scenario) => void;
  /** Runs the fight again as it is. */
  readonly onRerun: () => void;
  /**
   * How many Monte Carlo runs are done, absent before the first: read here alone, so a run coming
   * in renders the controls again, not the screen (ABA-333).
   */
  readonly progress?: FightProgress;
  /**
   * The fight is of an older build: Run, the primary button, fights this one (ABA-300), beside the
   * one tag that says so, where the toolbar keeps it in view (ABA-321).
   */
  readonly isOutOfDate?: boolean;
};

/**
 * How the fight runs: expected value, or Monte Carlo with its runs and seed, the fight's length either
 * way, Run again, or Run where the results are out of date, and how far it has got.
 */
export const RunControls = (props: RunControlsProps) => {
  const { strategy, length, monteCarlo, note, progress } = useRunControls(props);
  return (
    <div className={styles.controls} data-tutorial="run">
      <SegmentedControl {...strategy} />
      <NumberField {...length} />
      {monteCarlo === undefined ? (
        <span className={styles.note}>{note}</span>
      ) : (
        <>
          <NumberField {...monteCarlo.runs} />
          <NumberField {...monteCarlo.seed} />
          <Button variant={props.isOutOfDate ? 'primary' : 'secondary'} onPress={props.onRerun}>
            {props.isOutOfDate ? 'Run' : 'Run again'}
          </Button>
          {props.isOutOfDate && <span className={warningTag}>Out of date</span>}
        </>
      )}
      {progress !== undefined && (
        <div className={styles.progress}>
          <Progress {...progress} />
        </div>
      )}
    </div>
  );
};
