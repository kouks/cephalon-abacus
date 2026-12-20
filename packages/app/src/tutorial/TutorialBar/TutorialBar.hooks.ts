import { useCallback } from 'react';

import { setElementVars } from '@vanilla-extract/dynamic';

import { footRoom } from '@/ui/FootRoom.css';

import { PARTS, STEPS } from '../steps';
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

/** The step on now in words, and what passes it: none while the tutorial is closed. */
export const useTutorialBar = ({ tutorial, seen, onChange }: TutorialBarProps) => {
  const barRef = useFootRoom();
  const step = stepOf(tutorial);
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
    },
    handleSkip: () => onChange(passing(tutorial, 'skipped')),
    handleNext: () => onChange(passing(tutorial, 'done')),
    handleClose: () => onChange(closed(tutorial)),
  };
};
