import { TutorialBar } from '@/tutorial/TutorialBar/TutorialBar';

import { Footer } from '../Footer/Footer';
import type { OnScreen } from '../tutorialSeen';
import * as styles from './ScreenFoot.css';
import { useScreenFoot } from './ScreenFoot.hooks';

export type ScreenFootProps = {
  /** What the tutorial's steps read of the build screen. */
  readonly screen: OnScreen;
  /** Where the tutorial is kept: the browser's storage unless it says. */
  readonly storage?: Pick<Storage, 'getItem' | 'setItem'> | undefined;
};

/**
 * The build screen's foot: the footer, whose Tutorial starts the tutorial, and its bar under it. What
 * holds the bar is always on the page, so that a screen reader says the bar as it comes and each new
 * step.
 */
export const ScreenFoot = (props: ScreenFootProps) => {
  const { bar, footer } = useScreenFoot(props);
  return (
    <>
      <Footer {...footer} />
      <div className={styles.tutorial} aria-live="polite">
        {bar !== undefined && <TutorialBar {...bar} />}
      </div>
    </>
  );
};
