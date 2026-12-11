import type { Mark } from '@/graphs/events';
import type { Range } from '@/graphs/time';
import { TimeAxis } from '@/graphs/TimeAxis/TimeAxis';
import { UptimeRow } from '@/graphs/UptimeRow/UptimeRow';
import type { Row } from '@/sample/rows';

import * as styles from './TimelineView.css';

export type TimelineViewProps = {
  /** Each buff that earns stacks, then each status on the enemy. */
  readonly rows: readonly Row[];
  readonly lasted: number;
  /** The stretch shown: the whole run where absent. */
  readonly window?: Range;
  readonly marks?: readonly Mark[];
};

/** The run's buffs and the statuses on the enemy, a row each, at their stacks over the window. */
export const TimelineView = ({ rows, lasted, window, marks = [] }: TimelineViewProps) => {
  const start = window?.from ?? 0;
  const end = window?.until ?? lasted;
  return (
    <div className={styles.view}>
      {rows.length === 0 && (
        <p className={styles.note}>No buff earned stacks, and no status was on the enemy.</p>
      )}
      {rows.map(({ key, label, spans }) => (
        <UptimeRow key={key} label={label} spans={spans} start={start} end={end} marks={marks} />
      ))}
      <TimeAxis start={start} end={end} />
    </div>
  );
};
