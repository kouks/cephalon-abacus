import type { Result, SimulationResult } from '@abacus/engine';

import type { AttackWords } from '@/format/attackWords';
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
  /** The weapon's words for its shots: a melee weapon's swings (ABA-384). */
  readonly words: AttackWords;
  readonly onShowWarnings: () => void;
  /** Opens what is left out, and what is assumed (ABA-287). */
  readonly onShowLeftOut: () => void;
};

const NoticeButton = ({ words, onPress }: { words: string | undefined; onPress: () => void }) =>
  words !== undefined && (
    <Button variant="secondary" onPress={onPress}>
      {words}
    </Button>
  );

/**
 * A build's headline: burst, sustained, DoT, per shot and time to kill, what it warns of, and the
 * open assumptions it rests on.
 */
export const ResultsBar = (props: ResultsBarProps) => {
  const { metrics, warnings, leftOut, assumed } = useResultsBar(props);
  return (
    <div className={styles.bar}>
      <dl className={styles.metrics}>
        {metrics.map((metric) => (
          <HeadlineMetric key={metric.label} {...metric} />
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
