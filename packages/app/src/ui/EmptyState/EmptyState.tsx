import type { ReactNode } from 'react';

import * as styles from './EmptyState.css';

export type EmptyStateProps = {
  readonly title: string;
  /** What would fill it, and how. */
  readonly children: ReactNode;
  /** The button that fills it. */
  readonly action?: ReactNode;
};

/** Where something will be once there is any: no mods yet, no graphs, no warnings. */
export const EmptyState = ({ title, children, action }: EmptyStateProps) => (
  <div className={styles.empty}>
    <h3 className={styles.title}>{title}</h3>
    <p className={styles.text}>{children}</p>
    {action !== undefined && <div className={styles.action}>{action}</div>}
  </div>
);
