import { subhead } from '@/ui/Band.css';
import { Button } from '@/ui/Button/Button';
import { defined } from '@/ui/props';

import type { Seen } from '../step';
import type { Tutorial } from '../tutorial';
import * as styles from './TutorialBar.css';
import { useTutorialBar } from './TutorialBar.hooks';

export type TutorialBarProps = {
  readonly tutorial: Tutorial;
  /** What the steps read of the build and its fight. */
  readonly seen: Seen;
  readonly onChange: (tutorial: Tutorial) => void;
};

type Bar = ReturnType<typeof useTutorialBar>;

/** Which part it is in, and how far it is: a pip a step for the eye, and in words. */
const Where = ({ part, pips, count }: NonNullable<Bar['step']>) => (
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
 * control it means, with a ring on it, and Skip step, or Next where it is there to read. What holds it is always on the page, so that a screen reader says the
 * bar as it comes and each new step.
 */
export const TutorialBar = (props: TutorialBarProps) => {
  const { barRef, step, handleShow, handleSkip, handleNext, handleClose } = useTutorialBar(props);
  return (
    <div className={styles.foot} aria-live="polite">
      {step !== undefined && (
        <section ref={barRef} aria-label="Tutorial" className={styles.bar}>
          <Where {...step} />
          <div className={styles.step}>
            <h2 className={styles.title}>{step.title}</h2>
            <p className={styles.text}>{step.text}</p>
          </div>
          <div className={styles.actions} aria-live="off">
            <Button onPress={handleShow} {...defined({ disabledReason: step.whyNotShown })}>
              Show me
            </Button>
            {step.isToDo ? (
              <Button variant="ghost" onPress={handleSkip}>
                Skip step
              </Button>
            ) : (
              <Button variant="primary" onPress={handleNext}>
                Next
              </Button>
            )}
          </div>
          <div className={styles.close} aria-live="off">
            <Button variant="ghost" icon="close" label="Close the tutorial" onPress={handleClose} />
          </div>
        </section>
      )}
    </div>
  );
};
