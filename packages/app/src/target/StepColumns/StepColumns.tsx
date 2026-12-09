import type { ReactNode } from 'react';

import * as styles from './StepColumns.css';
import { useStepColumns } from './StepColumns.hooks';

export type StepColumnsProps = {
  readonly columns: readonly {
    readonly id: string;
    readonly title: string;
    /** What was picked in it, for the summary; absent: the columns after it stay shut. */
    readonly pick?: string;
    readonly content: ReactNode;
  }[];
};

/**
 * Columns that open one after another as each is picked, what was picked along the top, and the
 * left and right arrows between them.
 */
export const StepColumns = (props: StepColumnsProps) => {
  const { open, picks, idOf, handleKeyDown } = useStepColumns(props);
  return (
    <div className={styles.steps}>
      <ol className={styles.picks} aria-label="Picked">
        {picks.map((pick) => (
          <li key={pick.id} className={styles.pick}>
            {pick.pick}
          </li>
        ))}
      </ol>
      <div className={styles.columns}>
        {open.map((column) => (
          <section
            key={column.id}
            className={styles.column}
            aria-labelledby={idOf(column.id)}
            onKeyDownCapture={handleKeyDown}
          >
            <h3 id={idOf(column.id)} className={styles.title}>
              {column.title}
            </h3>
            {column.content}
          </section>
        ))}
      </div>
    </div>
  );
};
