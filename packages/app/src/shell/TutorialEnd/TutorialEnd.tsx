import type { Engine } from '@/engine/connectEngine';
import type { Tutorial } from '@/tutorial/tutorial';
import { subhead } from '@/ui/Band.css';
import { Button } from '@/ui/Button/Button';
import { hidden } from '@/ui/Control.css';
import { Dialog } from '@/ui/Dialog/Dialog';
import { Icon } from '@/ui/Icon/Icon';

import type { OnScreen } from '../tutorialSeen';
import * as styles from './TutorialEnd.css';
import { useTutorialEnd } from './TutorialEnd.hooks';

export type TutorialEndProps = {
  readonly engine: Pick<Engine, 'simulate'>;
  /** The build it ended on. */
  readonly screen: OnScreen;
  readonly tutorial: Tutorial;
  /** What the app has to go on to, each opening it. */
  readonly next: readonly { readonly label: string; readonly onPress: () => void }[];
  readonly onClose: () => void;
};

type End = ReturnType<typeof useTutorialEnd>;

/** What the build came to: its headline beside the bare weapon's. */
const Beside = ({ weapon, rows, isRunning }: Pick<End, 'weapon' | 'rows' | 'isRunning'>) => (
  <table className={styles.table} aria-busy={isRunning}>
    <thead>
      <tr>
        <td className={styles.head} />
        <th scope="col" className={styles.head}>{`Bare ${weapon}`}</th>
        <th scope="col" className={styles.head}>
          Your build
        </th>
      </tr>
    </thead>
    <tbody>
      {rows.map(({ label, bare, yours }) => (
        <tr key={label}>
          <th scope="row" className={styles.name}>
            {label}
          </th>
          <td className={styles.cell}>{bare}</td>
          <td className={styles.yours}>{yours}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

/** The tutorial's parts, a tick on each with no step skipped. */
const Parts = ({ parts }: Pick<End, 'parts'>) => (
  <ul aria-label="Parts done" className={styles.parts}>
    {parts.map(({ part, isDone }) => (
      <li key={part} className={styles.part}>
        {isDone && (
          <span className={styles.tick}>
            <Icon name="check" />
          </span>
        )}
        {part}
        {!isDone && <span className={hidden}>, not all of it</span>}
      </li>
    ))}
  </ul>
);

/**
 * The tutorial's end: what the build came to beside the bare weapon, which it fights for this, the
 * parts done, and what the app has to go on to.
 */
export const TutorialEnd = (props: TutorialEndProps) => {
  const { parts, handleOpenChange, ...beside } = useTutorialEnd(props);
  return (
    <Dialog
      title="Tutorial complete"
      isOpen
      onOpenChange={handleOpenChange}
      footNote={<span className={styles.note}>The tutorial stays in the footer.</span>}
      actions={
        <Button variant="primary" onPress={props.onClose}>
          Done
        </Button>
      }
    >
      <Beside {...beside} />
      <Parts parts={parts} />
      {props.next.length > 0 && (
        <>
          <h3 className={`${subhead} ${styles.nextHead}`}>Next</h3>
          <div className={styles.next}>
            {props.next.map(({ label, onPress }) => (
              <Button key={label} variant="secondary" onPress={onPress}>
                {label}
              </Button>
            ))}
          </div>
        </>
      )}
    </Dialog>
  );
};
