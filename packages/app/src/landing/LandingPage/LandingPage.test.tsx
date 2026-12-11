import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { engineNow } from '@/testing/engine';
import { library } from '@/testing/library';

import inGameTests from '../inGameTests.json';
import { LandingPage } from './LandingPage';

/** The page with a fight that never ends: the tests here are of its words and its call. */
const renderPage = () => {
  const onStart = vi.fn();
  render(
    <LandingPage
      engine={{ ...engineNow, simulate: () => new Promise(() => undefined) }}
      onStart={onStart}
    />,
  );
  return { onStart };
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
