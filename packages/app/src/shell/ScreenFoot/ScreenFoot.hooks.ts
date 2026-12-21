import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

import { browserStorage } from '@/sample/stored';
import { isOnPage, marked, press, sightAfter, watchPage } from '@/tutorial/page';
import type { Seen, Sight } from '@/tutorial/step';
import { loadTutorial, saveTutorial, TUTORIAL_KEY } from '@/tutorial/storedTutorial';
import { isOver, settled, started, stepOf, type Tutorial } from '@/tutorial/tutorial';

import { type OnScreen, seenOf } from '../tutorialSeen';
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

/** What the steps read: of the build and its fight, and of the page while the tutorial is on. */
const useSeen = (screen: OnScreen, isOn: boolean): Seen => ({
  ...seenOf(screen),
  targetDialog: useSight(marked('target-dialog'), isOn),
  pickedRun: useSight(marked('picked-run'), isOn),
  openShot: useSight(`${marked('events')} [aria-expanded="true"]`, isOn),
});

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

/**
 * Whether to offer the tutorial: until it is answered, over reloads, as it is kept from the answer
 * on. Whoever comes by a shared link has it kept for them. Where nothing can be kept, it isn't
 * offered: Not now couldn't be.
 */
const isUnanswered = (storage: ScreenFootProps['storage']) =>
  storage?.getItem(TUTORIAL_KEY) === null;

type Refs = {
  readonly barRef: RefObject<HTMLDivElement | null>;
  readonly tutorialRef: RefObject<HTMLButtonElement | null>;
};

/** What each answer to the offer does, and where the focus goes as its dialog does. */
const offerOf = (tutorial: Tutorial, onAnswer: (next: Tutorial) => void, refs: Refs) => {
  const answering = (next: Tutorial, focused: () => HTMLElement | null | undefined) => () => {
    // Gone before the focus moves: while a dialog is open, it keeps it.
    flushSync(() => {
      onAnswer(next);
    });
    focused()?.focus({ preventScroll: true });
  };
  return {
    onStart: answering(started(tutorial), () => refs.barRef.current?.querySelector('button')),
    onNotNow: answering(tutorial, () => refs.tutorialRef.current),
  };
};

/** The tutorial as the browser keeps it, from the answer to its offer on. */
const useKept = (storage: ScreenFootProps['storage']) => {
  const [isOffered, setOffered] = useState(() => isUnanswered(storage));
  const [kept, setTutorial] = useState(() => loadTutorial(storage));
  useEffect(() => {
    if (!isOffered) saveTutorial(storage, kept);
  }, [isOffered, storage, kept]);
  const answer = (next: Tutorial) => {
    setOffered(false);
    setTutorial(next);
  };
  return { isOffered, kept, setTutorial, answer };
};

/** The tutorial, kept in the browser, past every step the build on screen already meets. */
export const useScreenFoot = ({ screen, engine, storage = browserStorage() }: ScreenFootProps) => {
  const { isOffered, kept, setTutorial, answer } = useKept(storage);
  // Ended on an earlier visit, its end was shown then.
  const [isEndSeen, setEndSeen] = useState(() => isOver(kept));
  const seen = useSeen(screen, kept.isOn);
  const tutorial = settled(kept, seen);
  if (tutorial !== kept) setTutorial(tutorial);
  const refs: Refs = { barRef: useRef(null), tutorialRef: useRef(null) };
  const step = stepOf(tutorial);
  const closeEnd = () => {
    setEndSeen(true);
  };
  return {
    offer: isOffered && offerOf(tutorial, answer, refs),
    barRef: refs.barRef,
    bar: step !== undefined && {
      ...{ tutorial, step, seen },
      onChange: (next: Tutorial) => {
        setTutorial(next);
        // Back to what starts it again, as the bar goes with the button pressed.
        if (!next.isOn) refs.tutorialRef.current?.focus({ preventScroll: true });
      },
    },
    footer: {
      tutorialRef: refs.tutorialRef,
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
