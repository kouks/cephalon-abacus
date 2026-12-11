import { render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';

import type { Engine } from '@/engine/connectEngine';

import { App } from './App';

const engine: Engine = {
  catalog: () => Promise.resolve({ weapons: [], targets: [] }),
  library: () => new Promise(() => undefined),
  evaluate: () => Promise.resolve(undefined),
  gains: () => Promise.resolve(undefined),
  simulate: () => Promise.resolve(undefined),
  sampleRun: () => Promise.resolve(undefined),
};

/** The app at a path, as the router finds it. */
const at = (path: string) => (
  <MemoryRouter initialEntries={[path]}>
    <App engine={engine} />
  </MemoryRouter>
);

it('opens the build screen at /build, the app name its heading, while the library loads', () => {
  const page = renderToStaticMarkup(at('/build'));
  expect(page).toMatch(/<h1[^>]*>Cephalon Abacus<\/h1>/);
  expect(page).toContain('Loading the library');
  expect(page).not.toContain('Scenario, as JSON');
});

it.each(['/', '/nowhere'])('goes from %s to the build screen', async (path) => {
  render(at(path));
  expect(await screen.findByText('Loading the library')).toBeTruthy();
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
