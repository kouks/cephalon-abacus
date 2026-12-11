import { DensityPreset } from '@/target/DensityPreset/DensityPreset';

import { numeric, ruled } from '../Table.css';
import * as styles from './GroupTable.css';
import { useGroupTable } from './GroupTable.hooks';

export type GroupTableProps = {
  /** "Large room · Grineer · level 150". */
  readonly name: string;
  readonly rows: readonly {
    readonly name: string;
    readonly count: number;
    /** "Eximus", where it is one. */
    readonly kind: string | undefined;
  }[];
};

/** A battle group: its preset, the enemies in it and how many of each, and that it is still to come. */
export const GroupTable = (props: GroupTableProps) => {
  const { makeUp, total } = useGroupTable(props);
  return (
    <div className={styles.group}>
      <div className={styles.head}>
        <DensityPreset name={props.name} makeUp={makeUp} layout="spread" />
        <span className={styles.badge}>Coming next</span>
      </div>
      <table className={ruled} aria-label="The enemies in the battle group">
        <thead>
          <tr>
            <th scope="col">Enemy</th>
            <th scope="col">Kind</th>
            <th scope="col" className={numeric}>
              Count
            </th>
          </tr>
        </thead>
        <tbody>
          {props.rows.map(({ name, kind, count }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{kind}</td>
              <td className={numeric}>{count}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">In all</th>
            <td />
            <td className={numeric}>{total}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};
