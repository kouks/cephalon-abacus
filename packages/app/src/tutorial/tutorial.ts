import type { Seen, Step } from './step';
import { STEPS } from './steps';

/** How a step was passed: by doing or reading it, or by Skip step. */
export type Outcome = 'done' | 'skipped';

/** How far the tutorial has got: a step for each outcome, the one after them on now. */
export type Tutorial = {
  /** Whether its bar is on the screen: closed, it keeps its place. */
  readonly isOn: boolean;
  readonly passed: readonly Outcome[];
};

export const NOT_STARTED: Tutorial = { isOn: false, passed: [] };

/** Started, or picked up where it was closed; after the end, from the start again. */
export const started = ({ passed }: Tutorial): Tutorial => ({
  isOn: true,
  passed: passed.length < STEPS.length ? passed : [],
});

export const closed = (tutorial: Tutorial): Tutorial => ({ ...tutorial, isOn: false });

/** On to the next step, or away after the last. */
export const passing = ({ passed }: Tutorial, outcome: Outcome): Tutorial => {
  const all = [...passed, outcome];
  return { isOn: all.length < STEPS.length, passed: all };
};

/** The step on now, or none while it is closed. */
export const stepOf = ({ isOn, passed }: Tutorial): Step | undefined =>
  isOn ? STEPS[passed.length] : undefined;

const isWithout = ({ without }: Step, seen: Seen) => without?.isSo(seen) === true;

/** Whether a step still waits for what it asks: then it offers Skip step, not Next. */
export const isToDo = (step: Step, seen: Seen) =>
  step.isMet !== undefined && !step.isMet(seen) && !isWithout(step, seen);

/** What a step says, by whether there is anything to do it with. */
export const textOf = (step: Step, seen: Seen) =>
  step.without !== undefined && isWithout(step, seen) ? step.without.text : step.text;

/** Past every step already met: done, whenever it was done. */
export const settled = (tutorial: Tutorial, seen: Seen): Tutorial =>
  stepOf(tutorial)?.isMet?.(seen) === true ? settled(passing(tutorial, 'done'), seen) : tutorial;
