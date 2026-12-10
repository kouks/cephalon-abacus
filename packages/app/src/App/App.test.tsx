import { renderToStaticMarkup } from 'react-dom/server';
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

it('opens on the build screen, the app name its heading, while the library loads', () => {
  const page = renderToStaticMarkup(<App engine={engine} path="/" />);
  expect(page).toMatch(/<h1[^>]*>Cephalon Abacus<\/h1>/);
  expect(page).toContain('Loading the library');
  expect(page).not.toContain('Scenario, as JSON');
});

it('renders the debug page at /debug, under the app name', () => {
  const page = renderToStaticMarkup(<App engine={engine} path="/debug" />);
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
