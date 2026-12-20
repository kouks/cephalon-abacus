import { expect, it } from 'vitest';

import { memoryStorage } from '@/testing/storage';

import { PARTS, type Seen } from './step';
import { STEPS } from './steps';
import { loadTutorial, saveTutorial, TUTORIAL_KEY } from './storedTutorial';
import {
  closed,
  isOver,
  isToDo,
  NOT_STARTED,
  type Outcome,
  partsOf,
  passing,
  settled,
  started,
  stepOf,
  textOf,
} from './tutorial';

/** A bare build in expected value: nothing is done. */
const BARE: Seen = {
  mods: 0,
  hasArcane: false,
  hasConditionals: true,
  isConditionalSet: false,
  hasBuff: false,
  isMonteCarlo: false,
  hasRuns: false,
  targetDialog: 'unseen',
  pickedRun: 'unseen',
  openShot: 'unseen',
};

const at = (title: string) => {
  const index = STEPS.findIndex((step) => step.title === title);
  return { isOn: true, passed: Array<Outcome>(index).fill('done') };
};

const titleAfter = (title: string, seen: Partial<Seen>) =>
  stepOf(settled(at(title), { ...BARE, ...seen }))?.title;

it('has thirteen steps in five parts, 2, 3, 2, 2 and 4, each part’s together', () => {
  const counts = PARTS.map((part) => STEPS.filter((step) => step.part === part).length);
  expect(counts).toEqual([2, 3, 2, 2, 4]);
  expect(STEPS.map(({ part }) => part)).toEqual(
    PARTS.flatMap((part, index) => Array<string>(counts[index] ?? 0).fill(part)),
  );
});

it.each<[string, Partial<Seen>, Partial<Seen>]>([
  ['Pick a target', { targetDialog: 'there' }, { targetDialog: 'gone' }],
  ['Add a mod', {}, { mods: 1 }],
  ['Four more', { mods: 4 }, { mods: 5 }],
  ['Add an arcane', { mods: 9 }, { hasArcane: true }],
  ['Set a conditional', { hasArcane: true }, { isConditionalSet: true }],
  ['Add a buff', { isConditionalSet: true }, { hasBuff: true }],
  ['Run it as Monte Carlo', { isMonteCarlo: true }, { hasRuns: true }],
  ['Pick a run', { hasRuns: true }, { pickedRun: 'there' }],
  // Run again after a pick, the fight goes back to its median: it was picked all the same.
  ['Pick a run', { hasRuns: true }, { pickedRun: 'gone' }],
  ['Events', { openShot: 'there' }, { openShot: 'gone' }],
])('moves on from %s once it is done, not before', (title, before, done) => {
  expect(titleAfter(title, before)).toBe(title);
  expect(titleAfter(title, done)).not.toBe(title);
});

it('goes past every step already met, each done, to the first that isn’t', () => {
  const next = settled(at('Add a mod'), { ...BARE, mods: 8, hasArcane: true });
  expect(stepOf(next)?.title).toBe('Set a conditional');
  expect(next.passed).toEqual(['done', 'done', 'done', 'done', 'done']);
});

it('waits on a step there to read, however much is done', () => {
  expect(titleAfter('The numbers', { mods: 8, hasRuns: true })).toBe('The numbers');
});

it('says so where nothing waits for a condition, and there is nothing to do then', () => {
  const [step] = STEPS.filter(({ title }) => title === 'Set a conditional');
  const none = { ...BARE, hasConditionals: false };
  expect(step && isToDo(step, BARE)).toBe(true);
  expect(step && isToDo(step, none)).toBe(false);
  expect(step && textOf(step, none)).toMatch(/^Nothing on this build waits/);
  expect(stepOf(settled(at('Set a conditional'), none))).toBe(step);
});

it('keeps its place when closed, and starts over after the end', () => {
  const skipped = passing(started(NOT_STARTED), 'skipped');
  expect(stepOf(closed(skipped))).toBeUndefined();
  expect(started(closed(skipped))).toEqual(skipped);
  const end = passing(at('Events'), 'done');
  expect(end.isOn).toBe(false);
  expect(started(end)).toEqual({ isOn: true, passed: [] });
});

it('is kept in the browser, and not started where what was kept isn’t one', () => {
  const storage = memoryStorage();
  expect(loadTutorial(storage)).toBe(NOT_STARTED);
  saveTutorial(storage, at('Add a buff'));
  expect(loadTutorial(storage)).toEqual(at('Add a buff'));
  for (const kept of ['{', '{"isOn":true}', '{"isOn":true,"passed":["won"]}']) {
    storage.setItem(TUTORIAL_KEY, kept);
    expect(loadTutorial(storage)).toBe(NOT_STARTED);
  }
});

it('has done the parts with no step skipped, and is over after the last step', () => {
  const passed = STEPS.map(({ title }): Outcome => (title === 'Four more' ? 'skipped' : 'done'));
  expect(partsOf({ isOn: false, passed }).filter(({ isDone }) => !isDone)).toEqual([
    { part: 'Mods', isDone: false },
  ]);
  expect(isOver({ isOn: false, passed })).toBe(true);
  expect(isOver(at('Events'))).toBe(false);
});
