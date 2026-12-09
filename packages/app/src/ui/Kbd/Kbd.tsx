import { Fragment } from 'react';
import { Keyboard } from 'react-aria-components';

import * as styles from './Kbd.css';

export type KbdProps = {
  /** The keys pressed together, in order: `['Ctrl', 'V']`. */
  readonly keys: readonly string[];
};

/** A keyboard shortcut, each key in its own cap. */
export const Kbd = ({ keys }: KbdProps) => (
  <Keyboard className={styles.shortcut}>
    {keys.map((key, index) => (
      <Fragment key={key}>
        {index > 0 && <span className={styles.plus}>+</span>}
        <kbd className={styles.key}>{key}</kbd>
      </Fragment>
    ))}
  </Keyboard>
);
