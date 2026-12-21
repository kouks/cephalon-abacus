import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';

import { Pips } from '../Pips/Pips';
import { OFFER, STEPS } from '../steps';
import { NOT_STARTED } from '../tutorial';
import * as styles from './TutorialOffer.css';

export type TutorialOfferProps = {
  readonly onStart: () => void;
  readonly onNotNow: () => void;
};

/**
 * The tutorial, offered on a first visit until it is answered: its close button and Escape are Not
 * now, and a press outside is no answer.
 */
export const TutorialOffer = ({ onStart, onNotNow }: TutorialOfferProps) => (
  <Dialog
    title="Tutorial"
    isOpen
    isDismissable={false}
    onOpenChange={onNotNow}
    footNote={
      <span className={styles.note}>
        Not now leaves it under Tutorial, at the foot of the page.
      </span>
    }
    actions={
      <div className={styles.answers}>
        <Button variant="secondary" onPress={onNotNow}>
          Not now
        </Button>
        <Button variant="primary" onPress={onStart}>
          Start
        </Button>
      </div>
    }
  >
    <h3 className={styles.title}>{OFFER.title}</h3>
    <p className={styles.text}>{OFFER.text}</p>
    <p className={styles.length}>
      <Pips tutorial={NOT_STARTED} />
      {`${String(STEPS.length)} steps`}
    </p>
  </Dialog>
);
