import { TutorialBar } from '@/tutorial/TutorialBar/TutorialBar';

import { Footer } from '../Footer/Footer';
import type { OnScreen } from '../tutorialSeen';
import { useScreenFoot } from './ScreenFoot.hooks';

export type ScreenFootProps = {
  /** What the tutorial's steps read of the build screen. */
  readonly screen: OnScreen;
  /** Where the tutorial is kept: the browser's storage unless it says. */
  readonly storage?: Pick<Storage, 'getItem' | 'setItem'> | undefined;
};

/** The build screen's foot: the footer, whose Tutorial starts the tutorial, and its bar under it. */
export const ScreenFoot = (props: ScreenFootProps) => {
  const { bar, handleTutorial } = useScreenFoot(props);
  return (
    <>
      <Footer onTutorial={handleTutorial} />
      <TutorialBar {...bar} />
    </>
  );
};
