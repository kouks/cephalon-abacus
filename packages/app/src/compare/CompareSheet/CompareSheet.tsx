import type { ReactNode } from 'react';

import { hidden } from '@/ui/Control.css';

import type { BuildsMenuProps } from '../BuildsMenu/BuildsMenu';
import type { SheetBuild } from '../columns';
import { SheetGroup } from '../SheetGroup/SheetGroup';
import { SheetHead } from '../SheetHead/SheetHead';
import * as styles from './CompareSheet.css';
import { useCompareSheet } from './CompareSheet.hooks';

export type CompareSheetProps = {
  /** The compared builds, in tab order. */
  readonly builds: readonly SheetBuild[];
  /** Every build, for the menu that picks those compared. */
  readonly menu: BuildsMenuProps;
  readonly baseline: string;
  readonly onBaseline: (id: string) => void;
  /** Opens a build's tab. */
  readonly onOpen: (id: string) => void;
  /** The fight's rows, between the results and the groups. */
  readonly fight?: ReactNode;
};

type View = ReturnType<typeof useCompareSheet>;

type ResultProps = {
  readonly cell: View['results'][number]['cells'][number];
  readonly base: string;
};

const Result = ({ cell, base }: ResultProps) => (
  <td className={styles.resultValue}>
    <span className={styles.big}>{cell.value}</span>
    {cell.change !== undefined && (
      <span className={styles.change[cell.change.direction]}>
        {cell.change.text}
        <span className={hidden}>{` vs ${base}`}</span>
      </span>
    )}
    {cell.note !== undefined && <span className={styles.note}>{cell.note}</span>}
  </td>
);

/**
 * The compared builds side by side (ABA-407): a column each under its head, their results against
 * the baseline's, the fight, then where they differ, a group at a time.
 */
export const CompareSheet = (props: CompareSheetProps) => {
  const view = useCompareSheet(props);
  return (
    <section aria-label="Builds compared" className={styles.panel}>
      <div className={styles.scroll}>
        <table className={styles.table} style={view.style} aria-label="Builds compared">
          <colgroup>
            <col className={styles.rail} />
            {view.heads.map(({ id }) => (
              <col key={id} />
            ))}
          </colgroup>
          <SheetHead heads={view.heads} menu={props.menu} differing={view.differing} />
          <tbody>
            {view.results.map(({ label, cells }) => (
              <tr key={label}>
                <th scope="row" className={styles.resultName}>
                  {label}
                </th>
                {cells.map((cell, index) => (
                  <Result
                    key={view.heads[index]?.id ?? index}
                    cell={cell}
                    base={view.baselineName}
                  />
                ))}
              </tr>
            ))}
          </tbody>
          {props.fight}
          {view.groups.map((group) => (
            <SheetGroup key={group.id} group={group} view={view} />
          ))}
        </table>
      </div>
    </section>
  );
};
