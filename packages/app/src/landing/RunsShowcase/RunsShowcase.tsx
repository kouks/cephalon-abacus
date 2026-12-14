import type { SimulationResult } from '@abacus/engine';

import { Histogram } from '@/graphs/Histogram/Histogram';
import { Loading } from '@/ui/Loading/Loading';

import { SHOWCASE_RUNS } from '../showcase';
import * as styles from './RunsShowcase.css';
import { useRunsShowcase } from './RunsShowcase.hooks';

export type RunsShowcaseProps = {
  /** The fight's runs, once the engine has fought them. */
  readonly runs: SimulationResult | undefined;
};

/** The runs of a fight, the best first, its median lit: the analysis's own histogram. */
export const RunsShowcase = (props: RunsShowcaseProps) => {
  const histogram = useRunsShowcase(props);
  return (
    <div className={styles.runs}>
      {histogram === undefined ? (
        <Loading label={`Fighting ${String(SHOWCASE_RUNS)} runs`} lines={4} />
      ) : (
        <>
          <p className={styles.label}>{histogram.label}</p>
          <Histogram {...histogram} />
        </>
      )}
    </div>
  );
};
