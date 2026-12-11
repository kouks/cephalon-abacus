import type { ReactNode } from 'react';

import { frame, picture, split, text } from '../Page.css';
import * as styles from './Feature.css';

export type FeatureProps = {
  readonly title: string;
  /** What it does, in a sentence or two. */
  readonly children: ReactNode;
  /** The app's own panel that shows it, framed as the app frames it. */
  readonly picture: ReactNode;
};

/** One thing the app does: its title and words beside a panel of the app that shows it. */
export const Feature = ({ title, children, picture: shown }: FeatureProps) => (
  <div className={split}>
    <div className={text}>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.words}>{children}</p>
    </div>
    <div className={`${picture} ${frame}`}>{shown}</div>
  </div>
);
