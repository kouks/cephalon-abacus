import { pipsOf, type Tutorial } from '../tutorial';
import * as styles from './Pips.css';

export type PipsProps = { readonly tutorial: Tutorial };

/** How far the tutorial is, for the eye alone: a pip a step, by part. What it is with says it too. */
export const Pips = ({ tutorial }: PipsProps) => (
  <span className={styles.pips} aria-hidden>
    {pipsOf(tutorial).map(({ part, steps }) => (
      <span key={part} className={styles.group}>
        {steps.map(({ key, state }) => (
          <span key={key} className={styles.pip} data-state={state} />
        ))}
      </span>
    ))}
  </span>
);
