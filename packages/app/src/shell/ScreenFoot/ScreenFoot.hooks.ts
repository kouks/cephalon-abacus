import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

import { browserStorage } from '@/sample/stored';
import { isOnPage, marked, press, sightAfter, watchPage } from '@/tutorial/page';
import type { Sight } from '@/tutorial/step';
import { loadTutorial, saveTutorial } from '@/tutorial/storedTutorial';
import { isOver, settled, started, stepOf, type Tutorial } from '@/tutorial/tutorial';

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

/** What the end goes on to: each presses the button the screen has for it, once the end is closed. */
const NEXT = [
  { label: 'Compare it with another build', marks: ['compare', 'add-build'] },
  { label: 'Import a build from a screenshot', marks: ['import'] },
  { label: 'Share it', marks: ['share'] },
] as const;

/** Those the screen has now: the Compare tab has no build to import to. */
const nextOf = (close: () => void) =>
  NEXT.filter(({ marks }) => marks.some((mark) => isOnPage(marked(mark)))).map(
    ({ label, marks }) => ({
      label,
      onPress: () => {
        // Gone before the press: while a dialog is open, nothing under it takes focus.
        flushSync(close);
        press(marks);
      },
    }),
  );

/** The tutorial, kept in the browser, past every step the build on screen already meets. */
export const useScreenFoot = ({ screen, engine, storage = browserStorage() }: ScreenFootProps) => {
  const [kept, setTutorial] = useState(() => loadTutorial(storage));
  // Ended on an earlier visit, its end was shown then.
  const [isEndSeen, setEndSeen] = useState(() => isOver(kept));
  const seen = {
    ...seenOf(screen),
    targetDialog: useSight(marked('target-dialog'), kept.isOn),
    pickedRun: useSight(marked('picked-run'), kept.isOn),
    openShot: useSight(`${marked('events')} [aria-expanded="true"]`, kept.isOn),
  };
  const tutorial = settled(kept, seen);
  if (tutorial !== kept) setTutorial(tutorial);
  useEffect(() => saveTutorial(storage, tutorial), [storage, tutorial]);
  const tutorialRef = useRef<HTMLButtonElement>(null);
  const step = stepOf(tutorial);
  const closeEnd = () => {
    setEndSeen(true);
  };
  return {
    bar: step && {
      ...{ tutorial, step, seen },
      onChange: (next: Tutorial) => {
        setTutorial(next);
        // Back to what starts it again, as the bar goes with the button pressed.
        if (!next.isOn) tutorialRef.current?.focus({ preventScroll: true });
      },
    },
    footer: {
      tutorialRef,
      onTutorial: () => {
        setTutorial(started(tutorial));
        setEndSeen(false);
      },
    },
    end:
      isOver(tutorial) && !isEndSeen
        ? { engine, screen, tutorial, next: nextOf(closeEnd), onClose: closeEnd }
        : undefined,
  };
};
