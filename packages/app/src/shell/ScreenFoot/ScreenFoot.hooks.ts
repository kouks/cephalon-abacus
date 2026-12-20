import { useEffect, useState } from 'react';

import { browserStorage } from '@/sample/stored';
import { loadTutorial, saveTutorial } from '@/tutorial/storedTutorial';
import { settled, started } from '@/tutorial/tutorial';

import { seenOf } from '../tutorialSeen';
import type { ScreenFootProps } from './ScreenFoot';

/** The tutorial, kept in the browser, past every step the build on screen already meets. */
export const useScreenFoot = ({ screen, storage = browserStorage() }: ScreenFootProps) => {
  const [kept, setTutorial] = useState(() => loadTutorial(storage));
  const seen = seenOf(screen);
  const tutorial = settled(kept, seen);
  if (tutorial !== kept) setTutorial(tutorial);
  useEffect(() => saveTutorial(storage, tutorial), [storage, tutorial]);
  return {
    bar: { tutorial, seen, onChange: setTutorial },
    handleTutorial: () => setTutorial(started(tutorial)),
  };
};
