import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { SimulationResult } from '@abacus/engine';

import { FightTable } from '@/graphs/FightTable/FightTable';
import { Histogram } from '@/graphs/Histogram/Histogram';
import { ShareTable } from '@/graphs/ShareTable/ShareTable';
import { ruled } from '@/ui/Band.css';
import { Button } from '@/ui/Button/Button';
import { Disclosure } from '@/ui/Disclosure/Disclosure';
import { head, heading, summary } from '@/ui/Fold.css';
import { Loading } from '@/ui/Loading/Loading';
import { Panel } from '@/ui/Panel/Panel';
import { warningTag } from '@/ui/Tag.css';

import { ShortNumber } from '@/graphs/ShortNumber/ShortNumber';
import * as styles from './RunsSection.css';
import { useRunsSection } from './RunsSection.hooks';

export type RunsSectionProps = {
  readonly library: Library;
  readonly scenario: Scenario;
  /** The fight's runs; absent while the first is worked out. */
  readonly fight?: SimulationResult;
  /** Whether the fight is for an older scenario, while the engine works on this one. */
  readonly isStale?: boolean;
  /** The fight is of an older build, and none is coming until Run: tagged so, not busy (ABA-300). */
  readonly isOutOfDate?: boolean;
  /** The run picked to analyze, by its index; absent: the median. */
  readonly run?: number;
  /** That run fought again in full, for its own column beside all runs'. */
  readonly runFight?: SimulationResult;
  readonly onPick?: (run: number) => void;
};

type Body = NonNullable<ReturnType<typeof useRunsSection>['body']>;

/** The runs by time to kill or DPS, each bar picking one, or the one fight's numbers. */
const RunsPart = ({ runs }: Pick<Body, 'runs'>) =>
  runs.kind === 'expected' ? (
    <Panel variant="part" title="The fight">
      <dl className={styles.numbers}>
        {runs.numbers.map(({ key, value }) => (
          <div key={key} className={styles.number}>
            <dt>{key}</dt>
            <dd className={styles.value}>
              <ShortNumber>{value}</ShortNumber>
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  ) : (
    <Panel variant="part" title={runs.histogram.label}>
      <Histogram {...runs.histogram} />
      <div className={styles.foot}>
        <Disclosure title="Runs as a table">
          <FightTable {...runs.table} />
        </Disclosure>
        <span className={styles.hint}>Click a bar to analyze one of its runs</span>
      </div>
    </Panel>
  );

type Section = ReturnType<typeof useRunsSection>;

/** Its fold button, title and what it sums up to, and Out of date where it waits for Run. */
const Head = ({ section, isOutOfDate }: { section: Section; isOutOfDate: boolean }) => (
  <div className={`${head} ${styles.head}`}>
    <Button
      variant="ghost"
      icon={section.isOpen ? 'chevronDown' : 'chevronRight'}
      label={section.toggleLabel}
      isExpanded={section.isOpen}
      onPress={section.handleToggle}
    />
    <h2 id={section.headingId} className={`${heading} ${styles.title}`}>
      {section.title}
    </h2>
    {section.summary !== undefined && <span className={summary}>{section.summary}</span>}
    {isOutOfDate && <span className={`${warningTag} ${styles.narrowOnly}`}>Out of date</span>}
  </div>
);

/** Every run of the fight all told: the runs, damage by source and crit tier, and uptime. Folds. */
export const RunsSection = (props: RunsSectionProps) => {
  const section = useRunsSection(props);
  const isOutOfDate = props.isOutOfDate === true;
  // Out of date, it waits for Run, which the tag in its head says (ABA-321).
  const isUpdating = props.isStale === true && !isOutOfDate;
  return (
    <section aria-labelledby={section.headingId} className={styles.section} data-tutorial="runs">
      <Head section={section} isOutOfDate={isOutOfDate} />
      {section.isOpen && section.body === undefined && (
        <div className={styles.loading}>
          <Loading label="Running the fight" lines={3} />
        </div>
      )}
      {section.isOpen && section.body !== undefined && (
        <div
          className={`${ruled} ${styles.parts} ${isUpdating ? styles.stale : ''}`}
          aria-busy={isUpdating}
        >
          <RunsPart runs={section.body.runs} />
          {section.body.tables.map((table) => (
            <Panel key={table.label} variant="part" title={table.label}>
              <ShareTable {...table} />
            </Panel>
          ))}
        </div>
      )}
    </section>
  );
};
