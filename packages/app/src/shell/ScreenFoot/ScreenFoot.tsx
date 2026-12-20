import type { Engine } from '@/engine/connectEngine';
import { TutorialBar } from '@/tutorial/TutorialBar/TutorialBar';

import { Footer } from '../Footer/Footer';
import { TutorialEnd } from '../TutorialEnd/TutorialEnd';
import type { OnScreen } from '../tutorialSeen';
import * as styles from './ScreenFoot.css';
import { useScreenFoot } from './ScreenFoot.hooks';

export type ScreenFootProps = {
  /** What the tutorial's steps read of the build screen. */
  readonly screen: OnScreen;
  /** What the tutorial's end fights the bare weapon on. */
  readonly engine: Pick<Engine, 'simulate'>;
  /** Where the tutorial is kept: the browser's storage unless it says. */
  readonly storage?: Pick<Storage, 'getItem' | 'setItem'> | undefined;
};

/**
 * The build screen's foot: the footer, whose Tutorial starts the tutorial, its bar under it, which
 * offers it on a first visit, and its end. What holds the bar is always on the page, so that a
 * screen reader says the bar as it comes and each new step.
 */
export const ScreenFoot = (props: ScreenFootProps) => {
  const { bar, footer, end } = useScreenFoot(props);
  return (
    <>
      <Footer {...footer} />
      <div className={styles.tutorial} aria-live="polite">
        {bar !== false && <TutorialBar {...bar} />}
      </div>
      {end !== undefined && <TutorialEnd {...end} />}
    </>
  );
};
