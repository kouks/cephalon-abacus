import { must } from '@abacus/data/assert';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';

import type { Seen } from '../step';
import { STEPS } from '../steps';
import type { Outcome } from '../tutorial';
import { TutorialBar } from './TutorialBar';

const BARE: Seen = {
  mods: 0,
  hasArcane: false,
  hasConditionals: true,
  isConditionalSet: false,
  hasBuff: false,
  isMonteCarlo: true,
  hasRuns: false,
  targetDialog: 'unseen',
  pickedRun: 'unseen',
  openShot: 'unseen',
};

/** The bar at a step, over a page with what is given on it. */
const renderAt = (title: string, page: string) => {
  const step = must(
    STEPS.find((each) => each.title === title),
    'A step of that title',
  );
  const passed = Array<Outcome>(STEPS.indexOf(step)).fill('done');
  const host = document.createElement('main');
  host.innerHTML = page;
  document.body.append(host);
  const view = render(
    <TutorialBar tutorial={{ isOn: true, passed }} step={step} seen={BARE} onChange={vi.fn()} />,
  );
  return { host, view };
};

const ringed = () => [...document.querySelectorAll('[data-tutorial-ring]')].map(({ id }) => id);
const show = () => screen.getByRole('button', { name: 'Show me' });

// jsdom lays nothing out, so it has no scrolling, and nothing is in view: `view.test.ts` places it.
const scrollIntoView = vi.fn();
const scrolledTo = () => scrollIntoView.mock.contexts.map((each) => (each as Element).id);
beforeEach(() => {
  scrollIntoView.mockClear();
  Element.prototype.scrollIntoView = scrollIntoView;
  return () => {
    document.querySelectorAll('main').forEach((host) => {
      host.remove();
    });
  };
});

const LINE = '<button id="line" data-tutorial="buffs"></button>';
const LIST = '<div role="dialog"><div id="list" data-tutorial="buff-list"><input /></div></div>';

const SLOTS = '<div id="slots" data-tutorial="mods"></div>';
const SEARCH = '<div id="search" data-tutorial="mod-search"><input /></div>';

it('rings what the step means, and the ring moves into a dialog as it opens', async () => {
  const { host } = renderAt('Add a buff', LINE);
  expect(ringed()).toEqual(['line']);
  host.insertAdjacentHTML('beforeend', LIST);
  await waitFor(() => {
    expect(ringed()).toEqual(['list']);
  });
  host.querySelector('[role=dialog]')?.remove();
  await waitFor(() => {
    expect(ringed()).toEqual(['line']);
  });
});

it('brings the control into view as the step starts, and as it moves, but not the focus', async () => {
  const { host } = renderAt('Four more', SLOTS);
  expect(scrolledTo()).toEqual(['slots']);
  host.insertAdjacentHTML('beforeend', SEARCH);
  await waitFor(() => {
    expect(scrolledTo()).toEqual(['slots', 'search']);
  });
  expect(document.activeElement).toBe(document.body);
});

it('brings a control under a dialog into view once the dialog is gone', async () => {
  const { host } = renderAt('Add a mod', SLOTS);
  host.setAttribute('inert', '');
  await waitFor(() => {
    expect(show().getAttribute('aria-disabled')).toBe('true');
  });
  scrollIntoView.mockClear();
  host.removeAttribute('inert');
  await waitFor(() => {
    expect(scrolledTo()).toEqual(['slots']);
  });
});

it('shows it: scrolls to it and focuses the first thing to press in it', async () => {
  const { host } = renderAt('Four more', SLOTS + SEARCH);
  scrollIntoView.mockClear();
  await userEvent.click(show());
  expect(scrolledTo()).toEqual(['search']);
  expect(document.activeElement).toBe(host.querySelector('input'));
});

it('focuses what is there to read itself, where nothing in it takes focus', async () => {
  const { host } = renderAt('The numbers', '<dl data-tutorial="results"></dl>');
  await userEvent.click(show());
  expect(document.activeElement).toBe(host.querySelector('dl'));
});

it('says why where it has nothing to show: under a dialog, or not on the screen', async () => {
  const { host } = renderAt('Add a mod', SLOTS);
  host.setAttribute('inert', '');
  await waitFor(() => {
    expect(show().getAttribute('aria-disabled')).toBe('true');
  });
  scrollIntoView.mockClear();
  await userEvent.click(show());
  expect(scrollIntoView).not.toHaveBeenCalled();
  expect((await screen.findByRole('tooltip')).textContent).toBe('It’s under the dialog');
  host.removeAttribute('inert');
  host.replaceChildren();
  await waitFor(() => {
    expect(screen.getByRole('tooltip').textContent).toMatch(/^It isn’t on the screen now/);
  });
});

it('takes the ring off as it goes', () => {
  const { view } = renderAt('Add a mod', SLOTS);
  expect(ringed()).toEqual(['slots']);
  view.unmount();
  expect(ringed()).toEqual([]);
});
