import { must } from '@abacus/data/assert';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { evaluateNow } from '@/engine/evaluateNow';
import { library } from '@/testing/library';
import { memoryStorage } from '@/testing/storage';
import { TUTORIAL_KEY } from '@/tutorial/storedTutorial';

import { type Build, DEFAULT_BUILDS, withBuffs, withSlots } from '../builds';
import { BUILDS_KEY } from '../savedBuilds';
import { scenarioOf } from '../sharedWrites';
import type { OnScreen } from '../tutorialSeen';
import { ScreenFoot } from './ScreenFoot';

const BARE = must(DEFAULT_BUILDS.builds[0], 'The screen starts with a build');
const { shared } = DEFAULT_BUILDS;

/** The build as the screen has it, evaluated and not fought. */
const onScreen = (shown: Build): OnScreen => {
  const scenario = scenarioOf(shared, shown.build, library);
  const attacks = evaluateNow(scenario, library).byAttack;
  return {
    shown,
    scenario,
    attacks,
    run: { fight: undefined, fightScenario: undefined, isFightOutOfDate: false },
  };
};

/** The bare build with a module in each slot: "0" to "7", "exilus", "arcane". */
const withModules = (ids: Readonly<Record<string, string>>) =>
  withSlots(
    BARE,
    Object.fromEntries(Object.entries(ids).map(([slot, moduleId]) => [slot, { moduleId }])),
  );

const FOUR = { 0: 'hells-chamber', 1: 'primed-point-blank', 2: 'primed-ravage', 3: 'blaze' };
const FIVE = { ...FOUR, exilus: 'fatal-acceleration' };
const MERCILESS = { arcane: 'primary-merciless' };

/** The end's fights, which never answer here. */
const simulate = () => new Promise<undefined>(() => undefined);

/** The browser of someone who has been here: it kept their builds. */
const keptBuilds = () => {
  const storage = memoryStorage();
  storage.setItem(BUILDS_KEY, '{}');
  return storage;
};

const renderFoot = (first: Build = BARE, storage = keptBuilds()) => {
  const foot = (shown: Build) => (
    <ScreenFoot screen={onScreen(shown)} engine={{ simulate }} storage={storage} />
  );
  let page = render(foot(first));
  return {
    show: (shown: Build) => {
      page.rerender(foot(shown));
    },
    reload: () => {
      page.unmount();
      page = render(foot(first));
    },
  };
};

const press = (name: string) => userEvent.click(screen.getByRole('button', { name }));
/** Every step left, read or skipped. */
const passAll = async () => {
  while (bar() !== null)
    await userEvent.click(screen.getByRole('button', { name: /^(Next|Skip step)$/ }));
};
const bar = () => screen.queryByRole('region', { name: 'Tutorial' });
const heading = () => screen.getByRole('heading', { level: 2 }).textContent;

it('starts from the footer, and is passed by skipping, reading and doing', async () => {
  const { show } = renderFoot();
  expect(bar()).toBeNull();
  await press('Tutorial');
  expect(heading()).toBe('Pick a target');
  expect(screen.getByText('1 of 13')).toBeTruthy();
  await press('Skip step');
  expect(heading()).toBe('The numbers');
  await press('Next');
  expect(heading()).toBe('Add a mod');
  expect(screen.getByText('Part 2 of 5 · Mods')).toBeTruthy();
  show(withModules({ 0: 'hells-chamber' }));
  expect(heading()).toBe('Four more');
  // The exilus counts with the mods, the arcane doesn't.
  show(withModules({ ...FOUR, ...MERCILESS }));
  expect(heading()).toBe('Four more');
  show(withModules(FIVE));
  expect(heading()).toBe('Add an arcane');
});

it('asks for a conditional where the build has one to set, and is done once it is set', async () => {
  const { show } = renderFoot(withModules(FIVE));
  await press('Tutorial');
  await press('Skip step');
  await press('Next');
  await press('Skip step');
  // Nothing on it waits for a condition: there is only that to read.
  expect(screen.getByText(/^Nothing on this build waits/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Next' })).toBeTruthy();
  const merciless = withModules({ ...FIVE, ...MERCILESS });
  show(merciless);
  expect(screen.getByText(/^Stacks and on-kill effects/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Skip step' })).toBeTruthy();
  const conditionals = { all: 'off', overrides: [] } as const;
  show({ ...merciless, build: { ...merciless.build, conditionals } });
  expect(heading()).toBe('Add a buff');
  show(withBuffs(merciless, [{ moduleId: 'roar' }]));
  expect(heading()).toBe('Run it as Monte Carlo');
});

it('closes, keeps its place over a reload, and picks it up from the footer', async () => {
  const { reload } = renderFoot();
  await press('Tutorial');
  await press('Skip step');
  await press('Next');
  reload();
  expect(heading()).toBe('Add a mod');
  await press('Close the tutorial');
  expect(bar()).toBeNull();
  expect(document.activeElement?.textContent).toBe('Tutorial');
  reload();
  expect(bar()).toBeNull();
  await press('Tutorial');
  expect(heading()).toBe('Add a mod');
});

it('stays done when what did it is taken off', async () => {
  const { show } = renderFoot();
  await press('Tutorial');
  await press('Skip step');
  await press('Next');
  show(withModules({ 0: 'hells-chamber' }));
  show(BARE);
  expect(heading()).toBe('Four more');
});

it('is done once the target dialog has been open and is closed, since it was started', async () => {
  renderFoot();
  const target = document.createElement('div');
  document.body.append(target);
  const setOpen = (isOpen: boolean) => {
    target.toggleAttribute('data-tutorial', isOpen);
    if (isOpen) target.dataset['tutorial'] = 'target-dialog';
  };
  // Open and closed before the tutorial starts: that doesn't count.
  setOpen(true);
  setOpen(false);
  await press('Tutorial');
  expect(heading()).toBe('Pick a target');
  setOpen(true);
  await waitFor(() => {
    expect(heading()).toBe('Pick a target');
  });
  setOpen(false);
  await waitFor(() => {
    expect(heading()).toBe('The numbers');
  });
  target.remove();
  // To the end and over again: the target is to pick again.
  await passAll();
  await press('Done');
  await press('Tutorial');
  expect(heading()).toBe('Pick a target');
});

const end = () => screen.queryByRole('dialog', { name: 'Tutorial complete' });

it('shows its end once, after the last step, and Done gives the focus back', async () => {
  const { reload } = renderFoot();
  await press('Tutorial');
  expect(end()).toBeNull();
  await passAll();
  expect(end()).not.toBeNull();
  await press('Done');
  expect(end()).toBeNull();
  await waitFor(() => {
    expect(document.activeElement?.textContent).toBe('Tutorial');
  });
  reload();
  expect(end()).toBeNull();
  // Over again, and it ends again.
  await press('Tutorial');
  await passAll();
  expect(end()).not.toBeNull();
});

it('goes on to what the screen has a button for, and presses it', async () => {
  renderFoot();
  const onAdd = vi.fn();
  const add = document.createElement('button');
  add.dataset['tutorial'] = 'add-build';
  add.addEventListener('click', onAdd);
  document.body.append(add);
  await press('Tutorial');
  await passAll();
  // No build to import to or to share here, and one build alone has no Compare: it adds one.
  expect(screen.queryByRole('button', { name: 'Share it' })).toBeNull();
  await press('Compare it with another build');
  expect(end()).toBeNull();
  expect(onAdd).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(add);
  add.remove();
});

it('is offered on a first visit, and Not now puts it away for good', async () => {
  const { reload } = renderFoot(BARE, memoryStorage());
  expect(heading()).toBe('First build');
  expect(screen.getByText('13 steps')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Close the tutorial' })).toBeNull();
  await press('Not now');
  expect(bar()).toBeNull();
  expect(document.activeElement?.textContent).toBe('Tutorial');
  reload();
  expect(bar()).toBeNull();
  await press('Tutorial');
  expect(heading()).toBe('Pick a target');
});

it('starts from the offer, or the footer under it, and isn’t offered again', async () => {
  const { reload } = renderFoot(BARE, memoryStorage());
  await press('Start');
  expect(heading()).toBe('Pick a target');
  await press('Close the tutorial');
  expect(bar()).toBeNull();
  reload();
  expect(bar()).toBeNull();
  cleanup();
  renderFoot(BARE, memoryStorage());
  await press('Tutorial');
  await passAll();
  // Nor once it is over.
  expect(end()).not.toBeNull();
  expect(bar()).toBeNull();
});

it('is offered once the first numbers are in, as a region says only what comes into it', () => {
  const storage = memoryStorage();
  const numbers = onScreen(BARE);
  const foot = (attacks: OnScreen['attacks']) => (
    <ScreenFoot screen={{ ...numbers, attacks }} engine={{ simulate }} storage={storage} />
  );
  const page = render(foot(undefined));
  expect(bar()).toBeNull();
  page.rerender(foot(numbers.attacks));
  expect(heading()).toBe('First build');
  // Another weapon has none for a moment: the offer stays.
  page.rerender(foot(undefined));
  expect(heading()).toBe('First build');
});

it('isn’t offered where the tutorial was kept and the builds weren’t', () => {
  const storage = memoryStorage();
  storage.setItem(TUTORIAL_KEY, JSON.stringify({ isOn: false, passed: [] }));
  renderFoot(BARE, storage);
  expect(bar()).toBeNull();
});
