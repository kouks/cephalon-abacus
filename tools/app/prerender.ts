/**
 * `node tools/app/prerender.ts`, the end of the app's build (ABA-653): puts the landing page's HTML
 * in `dist/index.html`, for whoever reads it before or without its scripts, and keeps the page as
 * Vite built it for each other route, so a reload there doesn't flash the landing page.
 */
import { copyFile, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { build } from 'vite';

/**
 * The app's routes but the landing page (`App.tsx`), each a file the server gives its path, and
 * `404`, which it gives any other path with that status (`wrangler.jsonc`, ABA-654).
 */
const ROUTES = ['build', 'share', 'debug', '404'];

const ROOT = '<div id="root"></div>';

/** The fonts of the first screen's text, asked for at once, so it doesn't move as they arrive. */
const FONTS = /^saira-(?:latin-400|semi-condensed-latin-600)-normal-.*\.woff2$/;

const app = path.resolve(import.meta.dirname, '../../packages/app');
const index = path.join(app, 'dist/index.html');
const outDir = path.join(app, 'node_modules/.prerender');

// Built as the app is, so its class names and image addresses are those of the app's own files.
await build({
  root: app,
  logLevel: 'error',
  build: { ssr: 'src/landing/html.ts', outDir, emptyOutDir: true, copyPublicDir: false },
});
const { landingRoot } = (await import(pathToFileURL(path.join(outDir, 'html.js')).href)) as {
  readonly landingRoot: () => string;
};

const page = await readFile(index, 'utf8');
if (!page.includes(ROOT)) throw new Error(`${index} has no empty #root: run vite build first`);
for (const route of ROUTES) await copyFile(index, path.join(app, `dist/${route}.html`));
const preloads = (await readdir(path.join(app, 'dist/assets')))
  .filter((file) => FONTS.test(file))
  .map((file) => `<link rel="preload" href="/assets/${file}" as="font" crossorigin />`);
await writeFile(
  index,
  page.replace('</head>', `${preloads.join('')}</head>`).replace(ROOT, landingRoot),
);
