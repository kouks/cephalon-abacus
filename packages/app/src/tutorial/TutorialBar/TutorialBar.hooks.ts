import { type RefObject, useEffect, useRef, useSyncExternalStore } from 'react';

import { setElementVars } from '@vanilla-extract/dynamic';
import { useLandmark } from 'react-aria/useLandmark';

import { footRoom } from '@/ui/FootRoom.css';
import { defined } from '@/ui/props';

import { isHidden, showMe, targetOf, watchPage } from '../page';
import { RING } from '../Ring.css';
import { PARTS, type Step } from '../step';
import { OFFER, STEPS } from '../steps';
import { closed, isToDo, type Outcome, passing, started, textOf, type Tutorial } from '../tutorial';
import type { TutorialBarProps } from './TutorialBar';

/** A pip for each step, by part: how it was passed, or whether it is the one on now. */
const pipsOf = ({ isOn, passed }: Tutorial) =>
  PARTS.map((part) => ({
    part,
    steps: STEPS.flatMap((step, index) =>
      step.part === part
        ? [{ key: step.title, state: isOn && index === passed.length ? 'current' : passed[index] }]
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

/** The invitation, before any step: Not now is its close. */
const offerBar = ({ tutorial, onChange }: At) => ({
  part: 'Tutorial',
  count: `${String(STEPS.length)} steps`,
  ...OFFER,
  aside: {
    children: 'Not now',
    variant: 'ghost',
    onPress: () => {
      onChange(closed(tutorial));
    },
  } as const,
  main: {
    children: 'Start',
    variant: 'primary',
    onPress: () => {
      onChange(started(tutorial));
    },
  } as const,
  handleClose: undefined,
});

/** What the bar says and does, in a landmark that F6 goes to. */
export const useTutorialBar = ({ step, ...at }: TutorialBarProps) => {
  const ref = useRef<HTMLElement>(null);
  const { landmarkProps } = useLandmark({ role: 'region', 'aria-label': 'Tutorial' }, ref);
  useFootRoom(ref);
  const ring = useRing(step);
  return {
    bar: { ...landmarkProps, ref },
    pips: pipsOf(at.tutorial),
    ...(step === undefined ? offerBar(at) : stepBar(step, at, ring)),
  };
};
