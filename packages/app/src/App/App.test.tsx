import { render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';

import type { Engine } from '@/engine/connectEngine';
import '@/testing/tutorialAnswered';

import { App } from './App';

const engine: Engine = {
  catalog: () => Promise.resolve({ weapons: [], targets: [] }),
  library: () => new Promise(() => undefined),
  keptLibrary: () => undefined,
  onLibrary: () => () => undefined,
  userFiles: () => new Promise(() => undefined),
  evaluate: () => Promise.resolve(undefined),
  gains: () => Promise.resolve(undefined),
  simulate: () => Promise.resolve(undefined),
  sampleRun: () => Promise.resolve(undefined),
  keptFight: () => undefined,
};

/** The app at a path, as the router finds it, with the history entry's state. */
const at = (path: string, state?: unknown) => (
  <MemoryRouter initialEntries={[{ pathname: path, state }]}>
    <App engine={engine} />
  </MemoryRouter>
);

it('opens the build screen at /build, the app name its heading, while the library loads', () => {
  const page = renderToStaticMarkup(at('/build'));
  expect(page).toMatch(/<h1[^>]*><a[^>]*href="\/"[^>]*>(<svg.*<\/svg>)?Cephalon Abacus<\/a><\/h1>/);
  expect(page).toContain('Loading the library');
  expect(page).not.toContain('Scenario, as JSON');
});

it('titles the page with the build on screen, and with the app alone off it (ABA-397)', () => {
  // index.html's title, which React's goes in front of.
  document.head.innerHTML = '<title>The app</title>';
  const { unmount } = render(at('/build'));
  expect(document.title).toBe('Felarx – Cephalon Abacus');
  unmount();
  expect(document.title).toBe('The app');
  render(at('/'));
  expect(document.title).toBe('The app');
});

it.each(['/', '/nowhere'])('opens the landing page at %s', async (path) => {
  render(at(path));
  expect(await screen.findByRole('link', { name: 'Cephalon Abacus' })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Cephalon Abacus' })).toBeNull();
});

it.each([
  ['Warframe Wiki', 'https://wiki.warframe.com'],
  ['CC BY-NC-SA 3.0', 'https://creativecommons.org/licenses/by-nc-sa/3.0/'],
  ['Source on GitHub', 'https://github.com/kouks/cephalon-abacus'],
])('leaves the %s link at its own URL, outside the app', async (name, url) => {
  render(at('/build'));
  expect((await screen.findByRole('link', { name })).getAttribute('href')).toBe(url);
});

it('routes a link inside the app', async () => {
  render(at('/nowhere'));
  const home = await screen.findByRole('link', { name: 'Cephalon Abacus' });
  expect(home.getAttribute('href')).toBe('/');
});

it.each([
  [{ id: 'braton', name: 'Braton' }, 'Braton'],
  [{ id: 'braton' }, 'Felarx'],
  ['braton', 'Felarx'],
  [undefined, 'Felarx'],
])('starts the build screen, with %j in the history entry, on %s', (state, name) => {
  render(at('/build', state));
  expect(screen.getByRole('button', { name: `A · ${name}` })).toBeTruthy();
});

it('renders the debug page at /debug, under the app name', () => {
  const page = renderToStaticMarkup(at('/debug'));
  expect(page).toContain('<h1>Cephalon Abacus</h1>');
  const texts = [
    'Weapon',
    'Mods',
    'Target',
    'Scenario, as JSON',
    'Waiting for the engine',
    'Run the fight',
  ];
  for (const text of texts) {
    expect(page).toContain(text);
  }
  expect(page).toContain('braton');
});
