import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { SimulationResult } from '@abacus/engine';

import type { Engine } from '@/engine/connectEngine';
import { band } from '@/ui/Band.css';
import { defined } from '@/ui/props';

import { RunsSection } from '../RunsSection/RunsSection';
import { SampleRunSection } from '../SampleRunSection/SampleRunSection';
import { useAnalysis } from './Analysis.hooks';

export type AnalysisProps = {
  readonly engine: Engine;
  readonly library: Library;
  readonly scenario: Scenario;
  /** The build's tab, whose sample run is kept: another tab's never stands in for it (ABA-480). */
  readonly tab: string;
  /** The fight's runs; absent while the first is worked out. */
  readonly fight?: SimulationResult;
  /** The scenario the fight is of. */
  readonly fightScenario?: Scenario;
  /** Whether the fight is for an older scenario, while the engine works on this one. */
  readonly isStale?: boolean;
  /** The fight is of an older build, and none is coming until Run (Monte Carlo, ABA-300). */
  readonly isOutOfDate?: boolean;
  /** Where the sample run's graphs are kept: the browser's storage unless it says. */
  readonly storage?: Pick<Storage, 'getItem' | 'setItem'>;
};

/** One band: the fight's runs all told, and one of them, picked there or by its cards, in full. */
export const Analysis = (props: AnalysisProps) => {
  const { isPicked, runs, sample } = useAnalysis(props);
  return (
    <div className={band} data-tutorial={isPicked ? 'picked-run' : undefined}>
      <RunsSection
        library={props.library}
        scenario={props.scenario}
        {...runs}
        {...defined({ fight: props.fight, isStale: props.isStale, isOutOfDate: props.isOutOfDate })}
      />
      <SampleRunSection
        library={props.library}
        {...sample}
        {...defined({ storage: props.storage })}
        isStale={props.isStale === true || sample.isStale}
      />
    </div>
  );
};
