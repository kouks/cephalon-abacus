import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { SimulationResult } from '@abacus/engine';

import type { Problem as ReplyProblem, Reply } from '@/engine/protocol';
import type { FightProgress } from '@/results/fightProgress';
import { ResultsBar } from '@/results/ResultsBar/ResultsBar';
import { RunControls } from '@/results/RunControls/RunControls';
import { TargetSummary } from '@/results/TargetSummary/TargetSummary';
import { EmptyState } from '@/ui/EmptyState/EmptyState';
import { Loading } from '@/ui/Loading/Loading';
import { defined } from '@/ui/props';

import { TargetDialog } from '../TargetDialog/TargetDialog';
import * as styles from './RunSection.css';
import { useRunSection } from './RunSection.hooks';

export type RunSectionProps = {
  readonly library: Library;
  readonly scenario: Scenario;
  /** The engine's answer to the scenario; absent while it works. */
  readonly reply?: Reply;
  readonly fight?: SimulationResult;
  readonly progress?: FightProgress;
  /** Whether the results are for an older scenario, while the engine works on this one. */
  readonly isStale?: boolean;
  /** Whether the fight is of an older scenario, while this one's waits or runs (ABA-297). */
  readonly isFightStale?: boolean;
  /** The fight is of an older build, and none is coming until Run (Monte Carlo, ABA-300). */
  readonly isFightOutOfDate?: boolean;
  readonly onChange: (scenario: Scenario) => void;
  readonly onRerun: () => void;
  /** The scenario against the target the dialog picked. */
  readonly onTargetChange: (scenario: Scenario) => void;
  readonly onShowWarnings: () => void;
  readonly onShowLeftOut: () => void;
  /** Whether it shows the build's results under the run: not on the Compare tab (ABA-408). */
  readonly hasResults?: boolean;
};

/** Why there are no results: what the Worker refused, or what the engine threw. */
const Problem = ({ problem }: { readonly problem: ReplyProblem }) =>
  problem.status === 'invalid' ? (
    <EmptyState title="The engine can’t read this build">
      <ul className={styles.problems}>
        {problem.problems.map((each) => (
          <li key={each}>{each}</li>
        ))}
      </ul>
    </EmptyState>
  ) : (
    <EmptyState title="The engine failed">{problem.message}</EmptyState>
  );

type TargetProps = Pick<RunSectionProps, 'library' | 'scenario' | 'onTargetChange'>;

/** The target in words and Change target, which opens the dialog, new each time. */
const Target = (props: TargetProps & { readonly run: ReturnType<typeof useRunSection> }) => (
  <div
    ref={props.run.targetRef}
    className={styles.target}
    data-tutorial={props.run.isTargetOpen ? 'target-dialog' : undefined}
  >
    <TargetSummary
      scenario={props.scenario}
      library={props.library}
      {...defined({ enemy: props.run.enemy, effectiveHealth: props.run.effectiveHealth })}
      onChange={props.run.handleChangeTarget}
      onTargetChange={props.onTargetChange}
    />
    {props.run.isTargetOpen && (
      <TargetDialog
        library={props.library}
        scenario={props.scenario}
        isOpen
        onOpenChange={props.run.handleTargetOpen}
        onChange={props.onTargetChange}
      />
    )}
  </div>
);

/** The results are the fight's too, so they update with it, unless it waits for Run (ABA-297). */
const isUpdating = ({ isStale, isFightStale, isFightOutOfDate }: RunSectionProps) =>
  isStale === true || (isFightStale === true && isFightOutOfDate !== true);

/** The build's results across, what stands in for them while the engine works, or its problem. */
const Results = ({
  reply,
  isFolded,
  ...props
}: RunSectionProps & { readonly isFolded: boolean }) => {
  const isBusy = isUpdating(props);
  return (
    <div
      className={isBusy ? `${styles.results} ${styles.stale}` : styles.results}
      aria-busy={isBusy}
      data-tutorial="results"
    >
      {reply === undefined && (
        <div className={styles.pad}>
          <Loading label="Working out the damage" lines={2} />
        </div>
      )}
      {reply?.status === 'evaluated' && (
        <ResultsBar
          result={reply.result}
          onShowWarnings={props.onShowWarnings}
          onShowLeftOut={props.onShowLeftOut}
          isFolded={isFolded}
          isGroup={props.scenario.group !== undefined}
          {...defined({ fight: props.fight, isFightOutOfDate: props.isFightOutOfDate })}
        />
      )}
      {reply !== undefined && reply.status !== 'evaluated' && (
        <div className={styles.pad}>
          <Problem problem={reply} />
        </div>
      )}
    </div>
  );
};

/** The target and how the fight runs side by side, and the build's results across under them. */
export const RunSection = ({ reply, ...props }: RunSectionProps) => {
  const run = useRunSection(reply);
  return (
    <section
      ref={run.sectionRef}
      aria-label="Target and run"
      className={styles.section}
      style={run.style}
      data-tutorial="band"
    >
      <Target {...props} run={run} />
      <div className={styles.run}>
        <RunControls
          scenario={props.scenario}
          onChange={props.onChange}
          onRerun={props.onRerun}
          {...defined({ progress: props.progress, isOutOfDate: props.isFightOutOfDate })}
        />
      </div>
      {props.hasResults !== false && (
        <Results {...props} isFolded={run.isFolded} {...defined({ reply })} />
      )}
    </section>
  );
};
