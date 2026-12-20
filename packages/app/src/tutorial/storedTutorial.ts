import { array, boolean, literal, object, union } from 'zod';

import { STEPS } from './steps';
import { NOT_STARTED, type Tutorial } from './tutorial';

/** Where the browser keeps the tutorial, by version: new steps or a new shape get a new key. */
export const TUTORIAL_KEY = 'abacus.tutorial.v1';

const tutorialSchema = object({
  isOn: boolean(),
  passed: array(union([literal('done'), literal('skipped')])).max(STEPS.length),
});

const parsed = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/** The tutorial as the browser kept it, or not started where it kept none it can read. */
export const loadTutorial = (storage: Pick<Storage, 'getItem'> | undefined): Tutorial => {
  const kept = tutorialSchema.safeParse(parsed(storage?.getItem(TUTORIAL_KEY) ?? ''));
  return kept.success ? kept.data : NOT_STARTED;
};

/** Keeps it in the browser; where it can't (blocked, full), it lasts the visit. */
export const saveTutorial = (storage: Pick<Storage, 'setItem'> | undefined, tutorial: Tutorial) => {
  try {
    storage?.setItem(TUTORIAL_KEY, JSON.stringify(tutorial));
  } catch {
    // Nothing to do: it stays as it is on the screen.
  }
};
