import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { setElementVars } from '@vanilla-extract/dynamic';

import { footRoom } from '@/ui/FootRoom.css';

import { isHidden, showMe, targetOf, watchPage } from '../page';
import { RING } from '../Ring.css';
import { PARTS, type Step } from '../step';
import { STEPS } from '../steps';
import { closed, isToDo, passing, stepOf, textOf, type Tutorial } from '../tutorial';
import type { TutorialBarProps } from './TutorialBar';

/** A pip for each step, by part: how it was passed, or whether it is the one on now. */
const pipsOf = ({ passed }: Tutorial) =>
  PARTS.map((part) => ({
    part,
    steps: STEPS.flatMap((step, index) =>
      step.part === part
        ? [{ key: step.title, state: index === passed.length ? 'current' : passed[index] }]
        : [],
    ),
  }));

const coverFoot = (height: number) => {
  setElementVars(document.documentElement, { [footRoom]: `${String(height)}px` });
};

/** Tells the page how much of its foot the bar covers, as it wraps. jsdom has no ResizeObserver. */
const useFootRoom = () =>
  // A stable ref, so React doesn't observe the bar again on every render.
  useCallback((bar: HTMLElement | null) => {
    if (bar === null || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => {
      coverFoot(Math.ceil(bar.getBoundingClientRect().height));
    });
    observer.observe(bar);
    return () => {
      observer.disconnect();
      coverFoot(0);
    };
  }, []);

/** The control the step means, with the ring on it, as the page changes under it. */
const useRing = (step: Step | undefined) => {
  const target = useSyncExternalStore(
    watchPage,
    () => step && targetOf(step),
    () => undefined,
  );
  const isUnderDialog = useSyncExternalStore(
    watchPage,
    () => target !== undefined && isHidden(target),
    () => false,
  );
  useEffect(() => {
    target?.setAttribute(RING, '');
    return () => target?.removeAttribute(RING);
  }, [target]);
  return { target, isUnderDialog };
};

/** Why Show me has nothing to show, if it has nothing. */
const whyNotShown = ({ target, isUnderDialog }: ReturnType<typeof useRing>) => {
  if (target === undefined) return 'It isn’t on the screen now: open a build’s tab';
  return isUnderDialog ? 'Close the dialog first' : undefined;
};

/** The step on now in words, and what passes it: none while the tutorial is closed. */
export const useTutorialBar = ({ tutorial, seen, onChange }: TutorialBarProps) => {
  const barRef = useFootRoom();
  const step = stepOf(tutorial);
  const ring = useRing(step);
  if (step === undefined) return { barRef, step };
  return {
    barRef,
    step: {
      part: `Part ${String(PARTS.indexOf(step.part) + 1)} of ${String(PARTS.length)} · ${step.part}`,
      count: `${String(tutorial.passed.length + 1)} of ${String(STEPS.length)}`,
      pips: pipsOf(tutorial),
      title: step.title,
      text: textOf(step, seen),
      isToDo: isToDo(step, seen),
      whyNotShown: whyNotShown(ring),
    },
    handleShow: () => {
      if (ring.target !== undefined) showMe(ring.target);
    },
    handleSkip: () => onChange(passing(tutorial, 'skipped')),
    handleNext: () => onChange(passing(tutorial, 'done')),
    handleClose: () => onChange(closed(tutorial)),
  };
};
