import type { Result, SimulationResult } from '@abacus/engine';

import { Button } from '@/ui/Button/Button';

import { HeadlineMetric } from '../HeadlineMetric/HeadlineMetric';
import * as styles from './ResultsBar.css';
import { useResultsBar } from './ResultsBar.hooks';

export type ResultsBarProps = {
  readonly result: Result;
  /** The fight over time, for the time to kill; absent until it has run. */
  readonly fight?: SimulationResult;
  /** The fight is of an older build, and none is coming until Run (Monte Carlo, ABA-300). */
  readonly isFightOutOfDate?: boolean;
  readonly onShowWarnings: () => void;
  readonly onShowLeftOut: () => void;
};

/** A build's headline: burst, sustained, DoT, per shot and time to kill, and what it warns of. */
export const ResultsBar = (props: ResultsBarProps) => {
  const { metrics, warnings, leftOut } = useResultsBar(props);
  return (
    <div className={styles.bar}>
      <dl className={styles.metrics}>
        {metrics.map((metric) => (
          <HeadlineMetric key={metric.label} {...metric} />
        ))}
      </dl>
      {(warnings !== undefined || leftOut !== undefined) && (
        <div className={styles.notices}>
          {warnings !== undefined && (
            <Button variant="secondary" onPress={props.onShowWarnings}>
              {warnings}
            </Button>
          )}
          {leftOut !== undefined && (
            <Button variant="secondary" onPress={props.onShowLeftOut}>
              {leftOut}
            </Button>
          )}
        </div>
      )}
    </div>
  );
};
