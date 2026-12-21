import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';

import { App } from '@/App/App';
import { BUILDS_KEY } from '@/shell/savedBuilds';
import { engineNow } from '@/testing/engine';

/** Its engine has the library in already and is asked for nothing else: no effect runs. */
const page = () =>
  renderToStaticMarkup(
    createElement(MemoryRouter, null, createElement(App, { engine: engineNow })),
  );

/** With builds kept, the page has their tabs on top, so it starts empty rather than jump down. */
const EMPTY_IF_KEPT = `<script>try{if(localStorage.getItem('${BUILDS_KEY}'))document.getElementById('root').replaceChildren()}catch{}</script>`;

/**
 * The page's `#root` with the landing page in it, for the build to put in `index.html`
 * (`tools/app/prerender.ts`, ABA-653).
 */
export const landingRoot = () => `<div id="root">${page()}</div>${EMPTY_IF_KEPT}`;
