import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { browserStorage } from '@/sample/stored';
import { isOnPage, sightAfter, watchPage } from '@/tutorial/page';
import type { Sight } from '@/tutorial/step';
import { loadTutorial, saveTutorial } from '@/tutorial/storedTutorial';
import { closed, settled, started, stepOf } from '@/tutorial/tutorial';

import { seenOf } from '../tutorialSeen';
import type { ScreenFootProps } from './ScreenFoot';

const watchNothing = () => () => undefined;

/** Whether the page has shown something since the tutorial was started or picked up. */
const useSight = (selector: string, isOn: boolean): Sight => {
  const isThere = useSyncExternalStore(
    isOn ? watchPage : watchNothing,
    () => isOnPage(selector),
    // Rendered with no page, as a test does, there is nothing on it.
    () => false,
  );
  const [was, setSight] = useState<Sight>('unseen');
  const sight = sightAfter(isOn ? was : 'unseen', isThere);
  if (sight !== was) setSight(sight);
  return sight;
};

/** The tutorial, kept in the browser, past every step the build on screen already meets. */
export const useScreenFoot = ({ screen, storage = browserStorage() }: ScreenFootProps) => {
  const [kept, setTutorial] = useState(() => loadTutorial(storage));
  const seen = {
    ...seenOf(screen),
    targetDialog: useSight('[data-tutorial="target-dialog"]', kept.isOn),
    pickedRun: useSight('[data-tutorial="picked-run"]', kept.isOn),
    openShot: useSight('[data-tutorial="events"] [aria-expanded="true"]', kept.isOn),
  };
  const tutorial = settled(kept, seen);
  if (tutorial !== kept) setTutorial(tutorial);
  useEffect(() => saveTutorial(storage, tutorial), [storage, tutorial]);
  const step = stepOf(tutorial);
  const tutorialRef = useRef<HTMLButtonElement>(null);
  const handleClose = () => {
    setTutorial(closed(tutorial));
    // Back to what picks it up again, as its close button goes.
    tutorialRef.current?.focus({ preventScroll: true });
  };
  return {
    bar: step && { tutorial, step, seen, onChange: setTutorial, onClose: handleClose },
    footer: { tutorialRef, onTutorial: () => setTutorial(started(tutorial)) },
  };
};
