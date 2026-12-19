import type { Result, SimulationResult } from '@abacus/engine';

import { Button } from '@/ui/Button/Button';

import { HeadlineMetric } from '../HeadlineMetric/HeadlineMetric';
import * as styles from './ResultsBar.css';
import { useResultsBar } from './ResultsBar.hooks';

export type ResultsBarProps = {
  readonly result: Result;
  /** The fight, which the metrics are of; absent until it has run. */
  readonly fight?: SimulationResult;
  /** The fight is of an older build, and none is coming until Run (Monte Carlo, ABA-300). */
  readonly isFightOutOfDate?: boolean;
  /** The target is a battle group: its time to clear, before a fight says so. */
  readonly isGroup?: boolean;
  readonly onShowWarnings: () => void;
  /** Opens what is left out, and what is assumed (ABA-287). */
  readonly onShowLeftOut: () => void;
  /** Stuck to the top on scroll: each metric without its strip and note (ABA-476). */
  readonly isFolded?: boolean;
};

const NoticeButton = ({ words, onPress }: { words: string | undefined; onPress: () => void }) =>
  words !== undefined && (
    <Button variant="secondary" onPress={onPress}>
      {words}
    </Button>
  );

/**
 * A build's headline from its fight: DPS, DoT DPS and the time to kill, or to clear a battle group,
 * what it warns of, and the open assumptions it rests on.
 */
export const ResultsBar = (props: ResultsBarProps) => {
  const { metrics, warnings, leftOut, assumed } = useResultsBar(props);
  return (
    <div className={styles.bar}>
      <dl className={styles.metrics}>
        {metrics.map((metric) => (
          <HeadlineMetric key={metric.label} {...metric} isFolded={props.isFolded === true} />
        ))}
      </dl>
      {[warnings, leftOut, assumed].some((words) => words !== undefined) && (
        <div className={styles.notices}>
          <NoticeButton words={warnings} onPress={props.onShowWarnings} />
          <NoticeButton words={leftOut} onPress={props.onShowLeftOut} />
          <NoticeButton words={assumed} onPress={props.onShowLeftOut} />
        </div>
      )}
    </div>
  );
};
