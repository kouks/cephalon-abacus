import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { browserStorage } from '@/sample/stored';
import { addBuild, DEFAULT_BUILDS } from '@/shell/builds';
import { loadBuilds, saveBuilds } from '@/shell/savedBuilds';
import { engineNow } from '@/testing/engine';
import { library, weaponOf } from '@/testing/library';

import inGameTests from '../inGameTests.json';
import { LandingPage } from './LandingPage';

/** The page with a fight that never ends: the tests here are of its words and its call. */
const renderPage = () => {
  const onStart = vi.fn();
  const onOpen = vi.fn();
  render(
    <LandingPage
      engine={{ ...engineNow, simulate: () => new Promise(() => undefined) }}
      onStart={onStart}
      onOpen={onOpen}
    />,
  );
  return { onStart, onOpen };
};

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
  expect(screen.getAllByText('Update 44, Hotfix 44.1.4.1', { exact: false })).toHaveLength(2);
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
  expect(screen.getByRole('dialog', { name: 'Pick a weapon' })).toBeTruthy();
  await userEvent.type(screen.getByRole('combobox', { name: 'Weapon' }), 'laetum');
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(onStart).toHaveBeenCalledWith(library.weapons.get('laetum'));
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
