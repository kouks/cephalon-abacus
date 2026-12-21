import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { browserStorage } from '@/sample/stored';
import { addBuild, DEFAULT_BUILDS } from '@/shell/builds';
import { HISTOGRAM_LABELS, runValuesOf } from '@/shell/runsSummary';
import { loadBuilds, saveBuilds } from '@/shell/savedBuilds';
import { engineNow } from '@/testing/engine';
import { library, weaponOf } from '@/testing/library';

import inGameTests from '../inGameTests.json';
import { SHOWCASE_RUN } from '../showcase';
import { LandingPage } from './LandingPage';

/** The page, its engine's fights watched: it should ask for none. */
const renderPage = () => {
  const onStart = vi.fn();
  const onOpen = vi.fn();
  const simulate = vi.fn(engineNow.simulate);
  const sampleRun = vi.fn(engineNow.sampleRun);
  render(
    <LandingPage
      engine={{ ...engineNow, simulate, sampleRun }}
      onStart={onStart}
      onOpen={onOpen}
    />,
  );
  return { onStart, onOpen, simulate, sampleRun };
};

it('shows the showcase’s runs and shot kept ahead of time, and fights nothing (ABA-398)', async () => {
  const { simulate, sampleRun } = renderPage();
  expect(await screen.findByText(`Shot ${String(SHOWCASE_RUN.shot.number)}`)).toBeTruthy();
  expect(screen.getByText(SHOWCASE_RUN.where, { exact: false })).toBeTruthy();
  expect(screen.getByText(HISTOGRAM_LABELS[runValuesOf(SHOWCASE_RUN.spread).unit])).toBeTruthy();
  expect(simulate).not.toHaveBeenCalled();
  expect(sampleRun).not.toHaveBeenCalled();
});

it('opens on the library once it is in, with no loading state first (ABA-653)', () => {
  renderPage();
  expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
  expect(screen.queryByText('Loading the library')).toBeNull();
});

it('counts the library and the in-game tests in its words', async () => {
  renderPage();
  expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
  const mods = [...library.modules.values()].filter(({ kind }) => kind === 'mod').length;
  expect(
    screen.getByText(
      new RegExp(`^${String(library.weapons.size)} weapons and ${String(mods)} mods`),
    ),
  ).toBeTruthy();
  expect(
    screen.getByText(new RegExp(`^${String(library.enemies.size)} enemies at any level`)),
  ).toBeTruthy();
  expect(
    screen.getByText(new RegExp(`All ${String(inGameTests.count)} run on every change`)),
  ).toBeTruthy();
  expect(screen.getAllByText('Update 45, Hotfix 45.0.5.1', { exact: false })).toHaveLength(2);
});

it('links each in-game test shown to its issue', async () => {
  renderPage();
  const table = await screen.findByRole('table', { name: 'In-game tests' });
  for (const { id, issue } of inGameTests.tests) {
    const link = within(table).getByRole('link', { name: id });
    expect(link.getAttribute('href')).toBe(
      `https://github.com/kouks/cephalon-abacus/issues/${String(issue)}`,
    );
  }
});

it('starts a build of the weapon picked from its call', async () => {
  const { onStart } = renderPage();
  const [call] = await screen.findAllByRole('button', { name: 'Create your first build' });
  await userEvent.click(call ?? document.body);
  expect(screen.getByRole('dialog', { name: 'Add build' })).toBeTruthy();
  await userEvent.type(screen.getByRole('combobox', { name: 'Weapon' }), 'laetum');
  await userEvent.keyboard('{ArrowDown}{Enter}');
  // The first build: A, named as typed (ABA-488).
  expect(screen.getByText('A · Laetum')).toBeTruthy();
  await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Heat');
  await userEvent.click(screen.getByRole('button', { name: 'Add build' }));
  expect(onStart).toHaveBeenCalledWith(library.weapons.get('laetum'), 'Heat');
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('has its own header without builds kept, and no tabs', async () => {
  renderPage();
  expect(await screen.findByRole('link', { name: 'Cephalon Abacus' })).toBeTruthy();
  expect(screen.queryByRole('navigation', { name: 'Builds' })).toBeNull();
});

it('has the builds’ tabs once kept, each opening the build screen on it', async () => {
  saveBuilds(browserStorage(), addBuild(DEFAULT_BUILDS, weaponOf('laetum')));
  const { onOpen, onStart } = renderPage();
  const [call] = await screen.findAllByRole('button', { name: 'Create a build' });
  expect(call).toBeTruthy();
  // The bar's name isn't a second heading: the hero's is the page's.
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  await userEvent.click(screen.getByRole('button', { name: 'A · Felarx' }));
  expect(onOpen).toHaveBeenCalledOnce();
  expect(loadBuilds(browserStorage())?.selected).toBe('1');
  expect(onStart).not.toHaveBeenCalled();
});

it('opens a new comparison of the builds kept on the build screen (ABA-486)', async () => {
  saveBuilds(browserStorage(), addBuild(DEFAULT_BUILDS, weaponOf('laetum')));
  const { onOpen } = renderPage();
  // Both builds ticked as it opens.
  await userEvent.click(await screen.findByRole('button', { name: 'Compare' }));
  await userEvent.click(screen.getByRole('button', { name: 'Compare' }));
  expect(onOpen).toHaveBeenCalledOnce();
  const kept = loadBuilds(browserStorage());
  expect(kept?.selected).toBe('c3');
  expect(kept?.comparisons?.map(({ id }) => id)).toEqual(['c3']);
});

it('opens a build added from the tabs on the build screen, named as typed (ABA-488)', async () => {
  saveBuilds(browserStorage(), DEFAULT_BUILDS);
  const { onOpen, onStart } = renderPage();
  await userEvent.click(await screen.findByRole('button', { name: 'Build' }));
  await userEvent.type(screen.getByRole('combobox', { name: 'Weapon' }), 'laetum');
  await userEvent.click(screen.getByRole('option', { name: 'Laetum' }));
  await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'Heat');
  expect(screen.getByText('B · Laetum · Heat')).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Add build' }));
  expect(onOpen).toHaveBeenCalledOnce();
  expect(onStart).not.toHaveBeenCalled();
  const kept = loadBuilds(browserStorage());
  expect(kept?.builds.map(({ name, label }) => [name, label])).toEqual([
    ['Felarx', undefined],
    ['Laetum', 'Heat'],
  ]);
  expect(kept?.selected).toBe('2');
});

it('letters the tabs in their new order once one is moved (ABA-489)', async () => {
  saveBuilds(browserStorage(), addBuild(DEFAULT_BUILDS, weaponOf('laetum')));
  renderPage();
  await userEvent.click(await screen.findByRole('button', { name: 'Actions for A · Felarx' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Move right' }));
  const builds = screen.getByRole('list', { name: 'Builds' });
  expect(
    within(builds)
      .getAllByRole('button', { name: /^[A-Z] · / })
      .map((tab) => tab.textContent),
  ).toEqual(['A · Laetum', 'B · Felarx']);
  expect(loadBuilds(browserStorage())?.builds.map(({ id }) => id)).toEqual(['2', '1']);
});
