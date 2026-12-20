import { type RefObject, useEffect, useRef, useSyncExternalStore } from 'react';

import { setElementVars } from '@vanilla-extract/dynamic';
import { useLandmark } from 'react-aria/useLandmark';

import { footRoom } from '@/ui/FootRoom.css';
import { defined } from '@/ui/props';

import { isHidden, showMe, targetOf, watchPage } from '../page';
import { RING } from '../Ring.css';
import { PARTS, type Step } from '../step';
import { STEPS } from '../steps';
import { closed, isToDo, type Outcome, passing, textOf, type Tutorial } from '../tutorial';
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
const useFootRoom = (ref: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const bar = ref.current;
    if (bar === null || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => {
      coverFoot(Math.ceil(bar.getBoundingClientRect().height));
    });
    observer.observe(bar);
    return () => {
      observer.disconnect();
      coverFoot(0);
    };
  }, [ref]);
};

/** The control the step means, with the ring on it, as the page changes under it. */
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
    target?.setAttribute(RING, '');
    return () => target?.removeAttribute(RING);
  }, [target]);
  return { target, isUnderDialog };
};

/** Why Show me has nothing to show, if it has nothing. */
const whyNotShown = ({ target, isUnderDialog }: ReturnType<typeof useRing>) => {
  if (target === undefined) return 'It isn’t on the screen now: open a build’s tab';
  return isUnderDialog ? 'It’s under the dialog' : undefined;
};

/** The step in words, what shows its control and what passes it, in a landmark that F6 goes to. */
export const useTutorialBar = ({ tutorial, step, seen, onChange }: TutorialBarProps) => {
  const ref = useRef<HTMLElement>(null);
  const { landmarkProps } = useLandmark({ role: 'region', 'aria-label': 'Tutorial' }, ref);
  useFootRoom(ref);
  const ring = useRing(step);
  const pass = (outcome: Outcome) => () => {
    onChange(passing(tutorial, outcome));
  };
  return {
    bar: { ...landmarkProps, ref },
    where: {
      part: `Part ${String(PARTS.indexOf(step.part) + 1)} of ${String(PARTS.length)} · ${step.part}`,
      count: `${String(tutorial.passed.length + 1)} of ${String(STEPS.length)}`,
      pips: pipsOf(tutorial),
    },
    title: step.title,
    text: textOf(step, seen),
    show: {
      ...defined({ disabledReason: whyNotShown(ring) }),
      onPress: () => {
        if (ring.target !== undefined) showMe(ring.target);
      },
    },
    pass: isToDo(step, seen)
      ? ({ label: 'Skip step', variant: 'ghost', onPress: pass('skipped') } as const)
      : ({ label: 'Next', variant: 'primary', onPress: pass('done') } as const),
    handleClose: () => {
      onChange(closed(tutorial));
    },
  };
};
