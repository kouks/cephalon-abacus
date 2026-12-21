import { PARTS, type Seen, type Step } from './step';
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
export const started = (tutorial: Tutorial): Tutorial => ({
  isOn: true,
  passed: isOver(tutorial) ? [] : tutorial.passed,
});

export const closed = (tutorial: Tutorial): Tutorial => ({ ...tutorial, isOn: false });

/** On to the next step, or away after the last. */
export const passing = ({ passed }: Tutorial, outcome: Outcome): Tutorial => {
  const all = [...passed, outcome];
  return { isOn: all.length < STEPS.length, passed: all };
};

/** Whether it has been to its end, each step done or skipped. */
export const isOver = ({ passed }: Tutorial) => passed.length >= STEPS.length;

/** The parts, each done where none of its steps was skipped. */
export const partsOf = ({ passed }: Tutorial) =>
  PARTS.map((part) => ({
    part,
    isDone: STEPS.every((step, index) => step.part !== part || passed[index] === 'done'),
  }));

/** A pip for each step, by part: how it was passed, or whether it is the one on now. */
export const pipsOf = ({ isOn, passed }: Tutorial) =>
  PARTS.map((part) => ({
    part,
    steps: STEPS.flatMap((step, index) =>
      step.part === part
        ? [{ key: step.title, state: isOn && index === passed.length ? 'current' : passed[index] }]
        : [],
    ),
  }));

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
