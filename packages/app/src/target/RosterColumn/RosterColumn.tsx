import { Button } from '@/ui/Button/Button';
import { ComboBox } from '@/ui/ComboBox/ComboBox';
import * as control from '@/ui/Control.css';
import { ErrorList } from '@/ui/ErrorList/ErrorList';
import { NumberField } from '@/ui/NumberField/NumberField';

import type { GroupContext } from '../group';
import { RoleMark } from '../RoleMark/RoleMark';
import * as styles from './RosterColumn.css';
import { useRosterColumn } from './RosterColumn.hooks';

export type RosterColumnProps = GroupContext & {
  /** Why the group can't fight yet (`problemsOf`). */
  readonly problems: readonly string[];
};

type Roster = ReturnType<typeof useRosterColumn>;

/** A kind's row: its role, name and effective health, an estimate's tag, its share or its count, and a × that takes it out. */
const Kind = ({ role, name, health, isEstimate, share, count, remove }: Roster['rows'][number]) => (
  <tr>
    <th scope="row">
      <span className={styles.name}>
        <RoleMark role={role} />
        <span className={styles.clipped}>{name}</span>
        {/* An Eximus's name says it is one. */}
        {role === 'heavy' && <span className={control.hidden}>, heavy</span>}
      </span>
      <span className={styles.health}>
        {health}
        {isEstimate && <span className={styles.estimate}>Estimate</span>}
      </span>
    </th>
    <td>
      <NumberField isCompact isLabelHidden areNotesHidden unit="percent" {...share} />
    </td>
    <td>
      <NumberField isCompact isLabelHidden areNotesHidden {...count} />
    </td>
    <td>
      <Button variant="ghost" icon="close" {...remove} />
    </td>
  </tr>
);

/** What the roster comes to, the shares marked where they don't add up. */
const Total = ({ enemies, health, share, isWhole, count }: Roster['total']) => (
  <tfoot>
    <tr>
      <th scope="row">
        <span className={styles.total}>{enemies}</span>
        <span className={styles.health}>{health}</span>
      </th>
      <td className={isWhole ? styles.sum : styles.wrongSum}>{share}</td>
      <td className={styles.sum}>{count}</td>
      <td />
    </tr>
  </tfoot>
);

/**
 * Who is in a battle group: each kind by a share or a count, what they come to, what doesn't add
 * up, and a search that adds another.
 */
export const RosterColumn = (props: RosterColumnProps) => {
  const { rows, total, hasEstimates, add } = useRosterColumn(props);
  const options = add.options.map(({ role, ...option }) => ({
    ...option,
    icon: <RoleMark role={role} />,
  }));
  return (
    <div className={styles.column}>
      <table className={styles.roster} aria-label="Roster">
        <thead>
          <tr>
            <th scope="col">Enemy</th>
            <th scope="col">Share</th>
            <th scope="col">Count</th>
            <th scope="col">
              <span className={control.hidden}>Remove</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <Kind key={row.id} {...row} />
          ))}
        </tbody>
        <Total {...total} />
      </table>
      <div className={styles.under}>
        <p className={styles.note}>Counts are taken first. Shares split the rest.</p>
        {hasEstimates && <p className={styles.note}>Estimate: no source gives this share</p>}
        {props.problems.length > 0 && <ErrorList errors={props.problems} />}
        <ComboBox {...add} options={options} />
      </div>
    </div>
  );
};
