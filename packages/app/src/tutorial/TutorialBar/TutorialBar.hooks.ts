import { type RefObject, useEffect, useRef, useSyncExternalStore } from 'react';

import { setElementVars } from '@vanilla-extract/dynamic';
import { useLandmark } from 'react-aria/useLandmark';

import { footRoom } from '@/ui/FootRoom.css';
import { defined } from '@/ui/props';

import { isHidden, targetOf, watchPage } from '../page';
import { RING } from '../Ring.css';
import { PARTS, type Step } from '../step';
import { STEPS } from '../steps';
import { closed, isToDo, type Outcome, passing, textOf } from '../tutorial';
import { bringIntoView, showMe } from '../view';
import type { TutorialBarProps } from './TutorialBar';

const coverFoot = (height: number) => {
  setElementVars(document.documentElement, { [footRoom]: `${String(height)}px` });
};

/**
 * Tells the page how much of its foot the bar covers: at each step, before its control is brought
 * into view above it, and as it wraps. jsdom has no ResizeObserver.
 */
const useFootRoom = (ref: RefObject<HTMLElement | null>, step: Step) => {
  useEffect(() => {
    const bar = ref.current;
    if (bar === null || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => {
      coverFoot(Math.ceil(bar.getBoundingClientRect().height));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      coverFoot(0);
    };
  }, [ref, step]);
};

/**
 * The control the step means, brought into view with the ring on it as the step starts, and again as
 * the page changes under it: a dialog opens, a tab is picked.
 */
const useRing = (step: Step) => {
  const target = useSyncExternalStore(
    watchPage,
    () => targetOf(step),
    () => undefined,
  );
  const isUnderDialog = useSyncExternalStore(
    watchPage,
    () => target !== undefined && isHidden(target),
    () => false,
  );
  useEffect(() => {
    if (target === undefined) return undefined;
    // It measures the control before the ring is back on it, which starts the ring's pulse over
    // where the step before had it on the same one.
    if (!isUnderDialog) bringIntoView(target);
    target.setAttribute(RING, '');
    return () => {
      target.removeAttribute(RING);
    };
  }, [step, target, isUnderDialog]);
  return { target, isUnderDialog };
};

/** Why Show me has nothing to show, if it has nothing. */
const whyNotShown = ({ target, isUnderDialog }: ReturnType<typeof useRing>) => {
  if (target === undefined) return 'It isn’t on the screen now: open a build’s tab';
  return isUnderDialog ? 'It’s under the dialog' : undefined;
};

type At = Pick<TutorialBarProps, 'tutorial' | 'seen' | 'onChange'>;

/** A step: where it is, its words, what shows its control and what passes it. */
const stepBar = (
  step: Step,
  { tutorial, seen, onChange }: At,
  ring: ReturnType<typeof useRing>,
) => {
  const pass = (outcome: Outcome) => () => {
    onChange(passing(tutorial, outcome));
  };
  return {
    part: `Part ${String(PARTS.indexOf(step.part) + 1)} of ${String(PARTS.length)} · ${step.part}`,
    count: `${String(tutorial.passed.length + 1)} of ${String(STEPS.length)}`,
    title: step.title,
    text: textOf(step, seen),
    aside: {
      children: 'Show me',
      ...defined({ disabledReason: whyNotShown(ring) }),
      onPress: () => {
        if (ring.target !== undefined) showMe(ring.target);
      },
    },
    main: isToDo(step, seen)
      ? ({ children: 'Skip step', variant: 'ghost', onPress: pass('skipped') } as const)
      : ({ children: 'Next', variant: 'primary', onPress: pass('done') } as const),
    handleClose: () => {
      onChange(closed(tutorial));
    },
  };
};

/** What the bar says and does, in a landmark that F6 goes to. */
export const useTutorialBar = ({ step, ...at }: TutorialBarProps) => {
  const ref = useRef<HTMLElement>(null);
  const { landmarkProps } = useLandmark({ role: 'region', 'aria-label': 'Tutorial' }, ref);
  useFootRoom(ref, step);
  const ring = useRing(step);
  return {
    bar: { ...landmarkProps, ref },
    tutorial: at.tutorial,
    ...stepBar(step, at, ring),
  };
};
