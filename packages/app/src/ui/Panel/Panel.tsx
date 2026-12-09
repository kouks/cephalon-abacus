import type { ReactNode } from 'react';

import * as styles from './Panel.css';
import { usePanel } from './Panel.hooks';

export type PanelProps = {
  readonly title: string;
  /** A line beside the title: "Simulated run, seed 1042". */
  readonly summary?: ReactNode;
  /** Buttons at the end of the header. */
  readonly actions?: ReactNode;
  readonly children: ReactNode;
};

/** A bordered section of a screen, with its heading and its actions. */
export const Panel = ({ title, summary, actions, children }: PanelProps) => {
  const { headingId } = usePanel();
  return (
    <section className={styles.panel} aria-labelledby={headingId}>
      <header className={styles.header}>
        <h2 id={headingId} className={styles.heading}>
          {title}
        </h2>
        {summary !== undefined && <span className={styles.summary}>{summary}</span>}
        {actions !== undefined && <div className={styles.actions}>{actions}</div>}
      </header>
      {children}
    </section>
  );
};
