import { subhead } from '@/ui/Band.css';
import { Button } from '@/ui/Button/Button';

import type { Seen, Step } from '../step';
import type { Tutorial } from '../tutorial';
import * as styles from './TutorialBar.css';
import { useTutorialBar } from './TutorialBar.hooks';

export type TutorialBarProps = {
  readonly tutorial: Tutorial;
  /** Its step on now. */
  readonly step: Step;
  /** What the steps read of the build and its fight. */
  readonly seen: Seen;
  readonly onChange: (tutorial: Tutorial) => void;
  readonly onClose: () => void;
};

type Bar = ReturnType<typeof useTutorialBar>;

/** Which part it is in, and how far it is: a pip a step for the eye, and in words. */
const Where = ({ part, pips, count }: Bar['where']) => (
  <div className={styles.where}>
    <p className={`${subhead} ${styles.part}`}>{part}</p>
    <span className={styles.pips} aria-hidden>
      {pips.map(({ part: of, steps }) => (
        <span key={of} className={styles.group}>
          {steps.map(({ key, state }) => (
            <span key={key} className={styles.pip} data-state={state} />
          ))}
        </span>
      ))}
    </span>
    <span className={styles.count}>{count}</span>
  </div>
);

/**
 * The tutorial's step at the foot of the screen: where it is, what to do, Show me, which goes to the
 * control it means, with a ring on it, and Skip step, or Next where it is there to read. It stays in
 * reach over an open dialog, as a toast does: a press on it doesn't close the dialog, and F6 goes to
 * it from inside.
 */
export const TutorialBar = (props: TutorialBarProps) => {
  const { bar, where, title, text, show, pass } = useTutorialBar(props);
  return (
    <section {...bar} className={styles.bar} data-react-aria-top-layer aria-keyshortcuts="F6">
      <Where {...where} />
      <div className={styles.step}>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.text}>{text}</p>
      </div>
      <div className={styles.actions} aria-live="off">
        <Button {...show}>Show me</Button>
        <Button variant={pass.variant} onPress={pass.onPress}>
          {pass.label}
        </Button>
      </div>
      <div className={styles.close} aria-live="off">
        <Button variant="ghost" icon="close" label="Close the tutorial" onPress={props.onClose} />
      </div>
    </section>
  );
};
