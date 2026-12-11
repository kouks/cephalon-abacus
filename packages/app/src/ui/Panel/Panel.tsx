import type { ReactNode } from 'react';

import * as styles from './Panel.css';
import { usePanel } from './Panel.hooks';

export type PanelProps = {
  readonly title: string;
  /** A line beside the title: "Simulated run, seed 1042". */
  readonly summary?: ReactNode;
  /** Buttons at the end of the header. */
  readonly actions?: ReactNode;
  /** `part`: one of a band's parts, flush, set off by the band's rules, its title a subhead. */
  readonly variant?: 'card' | 'part';
  readonly children: ReactNode;
};

/** A bordered section of a screen, with its heading and its actions, or a part of a band. */
export const Panel = ({ title, summary, actions, variant = 'card', children }: PanelProps) => {
  const { headingId } = usePanel();
  const isPart = variant === 'part';
  const Heading = isPart ? 'h3' : 'h2';
  return (
    <section className={isPart ? styles.part : styles.panel} aria-labelledby={headingId}>
      <header className={styles.header}>
        <Heading id={headingId} className={isPart ? styles.subhead : styles.heading}>
          {title}
        </Heading>
        {summary !== undefined && (
          <span className={isPart ? styles.partSummary : styles.summary}>{summary}</span>
        )}
        {actions !== undefined && <div className={styles.actions}>{actions}</div>}
      </header>
      {children}
    </section>
  );
};
