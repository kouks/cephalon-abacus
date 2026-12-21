import '@/theme/fonts';
import '@/theme/Global.css';

import { createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import { must } from '@abacus/data/assert';

import { App } from '@/App/App';
import { createEngine } from '@/engine/createEngine';
import { takeOver } from '@/landing/takeOver';
import { browserStorage } from '@/sample/stored';
import { BUILDS_KEY } from '@/shell/savedBuilds';
import { keepRivenIds } from '@/user/rivenIds';

const root = must(document.getElementById('root'), 'index.html has no #root element');

// Before the engine and the builds read what the browser keeps (ABA-509).
keepRivenIds(browserStorage(), [BUILDS_KEY]);

const engine = createEngine();
const app = createElement(App, { engine });

await takeOver(root, {
  ready: engine.library,
  render: () => {
    createRoot(root).render(
      createElement(StrictMode, null, createElement(BrowserRouter, null, app)),
    );
  },
});
