import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { SimulationResult } from '@abacus/engine';

import { Histogram } from '@/graphs/Histogram/Histogram';
import { ShareBar } from '@/graphs/ShareBar/ShareBar';
import { Loading } from '@/ui/Loading/Loading';
import { Panel } from '@/ui/Panel/Panel';
import { SegmentedControl } from '@/ui/SegmentedControl/SegmentedControl';

import * as styles from './RunsSection.css';
import { useRunsSection } from './RunsSection.hooks';

export type RunsSectionProps = {
  readonly library: Library;
  readonly scenario: Scenario;
  /** The fight's runs; absent while the first is worked out. */
  readonly fight?: SimulationResult;
  /** Whether the fight is for an older scenario, while the engine works on this one. */
  readonly isStale?: boolean;
  /** The run picked to analyze, by its index; absent: the median. */
  readonly run?: number;
  readonly onPick?: (run: number) => void;
};

type Body = NonNullable<ReturnType<typeof useRunsSection>['body']>;

/** Time to kill: the runs by it, or the one fight's, and DPS. */
const TimeColumn = ({ body }: { readonly body: Body }) => (
  <div className={styles.column}>
    <h3 className={styles.title}>Time to kill</h3>
    {body.histogram !== undefined && <Histogram {...body.histogram} />}
    {body.notes.map((note) => (
      <p key={note} className={styles.note}>
        {note}
      </p>
    ))}
    <dl className={styles.numbers}>
      {body.dps.map(({ key, value }) => (
        <div key={key} className={styles.number}>
          <dt>{key}</dt>
          <dd className={styles.value}>{value}</dd>
        </div>
      ))}
    </dl>
  </div>
);

/** Each status and switch, a bar as long as its share of the fight up, and its stacks while up. */
const UptimeColumn = ({ uptime }: Pick<Body, 'uptime'>) => (
  <div className={styles.column}>
    <h3 className={styles.title}>Uptime</h3>
    {uptime.length === 0 && <p className={styles.note}>Nothing was up.</p>}
    <ul className={styles.uptime} aria-label="Uptime">
      {uptime.map(({ id, label, width, share, stacks }) => (
        <li key={id} className={styles.up}>
          <span className={styles.name}>{label}</span>
          <span className={styles.track} aria-hidden>
            <span className={styles.fill} style={{ width }} />
          </span>
          <span className={styles.value}>{share}</span>
          <span className={styles.stacks}>{stacks}</span>
        </li>
      ))}
    </ul>
  </div>
);

/** Every run of the fight all told: time to kill, damage by source and crit tier, and uptime. */
export const RunsSection = (props: RunsSectionProps) => {
  const section = useRunsSection(props);
  return (
    <Panel
      title={section.title}
      {...(section.summary === undefined ? {} : { summary: section.summary })}
      {...(section.picker === undefined
        ? {}
        : { actions: <SegmentedControl {...section.picker} /> })}
    >
      {section.body === undefined ? (
        <Loading label="Running the fight" lines={3} />
      ) : (
        <div
          className={props.isStale === true ? `${styles.columns} ${styles.stale}` : styles.columns}
          aria-busy={props.isStale}
        >
          <TimeColumn body={section.body} />
          <div className={styles.column}>
            <h3 className={styles.title}>Damage by source</h3>
            <ShareBar label="Damage by source" column="Source" shares={section.body.sources} />
            <h3 className={styles.title}>Hits by crit tier</h3>
            <ShareBar label="Hits by crit tier" column="Crit tier" shares={section.body.crits} />
          </div>
          <UptimeColumn uptime={section.body.uptime} />
        </div>
      )}
    </Panel>
  );
};
