import type { Spread } from '@abacus/engine';

import { Histogram } from '@/graphs/Histogram/Histogram';

import * as styles from './RunsShowcase.css';
import { useRunsShowcase } from './RunsShowcase.hooks';

export type RunsShowcaseProps = {
  /** How the fight's runs came out. */
  readonly spread: Spread;
};

/** The runs of a fight, the best first, its median lit: the analysis's own histogram. */
export const RunsShowcase = (props: RunsShowcaseProps) => {
  const histogram = useRunsShowcase(props);
  return (
    <div className={styles.runs}>
      <p className={styles.label}>{histogram.label}</p>
      <Histogram {...histogram} />
    </div>
  );
};
