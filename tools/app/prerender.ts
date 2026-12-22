/**
 * `node tools/app/prerender.ts`, the end of the app's build (ABA-653): puts the landing page's HTML
 * in `dist/index.html`, for whoever reads it before or without its scripts, and keeps the page as
 * Vite built it for each other route, so a reload there doesn't flash the landing page. The guides
 * (ABA-651) get a page each, whole, with their own head and no script, and the sitemap lists them.
 */
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { build } from 'vite';

/**
 * The app's routes but the landing page and the guides (`App.tsx`), each a file the server gives
 * its path, and `404`, which it gives any other path with that status (`wrangler.jsonc`, ABA-654).
 */
const ROUTES = ['build', 'share', 'debug', '404'];

const ROOT = '<div id="root"></div>';

/** `index.html`'s part that a guide has its own of: its title, description, address and card. */
const PAGE = /<!-- page:[\s\S]*<!-- \/page -->/;

/** The app's scripts, which a guide's page goes without: nothing on it needs them. */
const SCRIPTS = /\s*<(?:script type="module"[^>]*><\/script|link rel="modulepreload"[^>]*)>/g;

/** The fonts of the first screen's text, asked for at once, so it doesn't move as they arrive. */
const FONTS = /^saira-(?:latin-400|semi-condensed-latin-600)-normal-.*\.woff2$/;

const app = path.resolve(import.meta.dirname, '../../packages/app');
const dist = path.join(app, 'dist');
const index = path.join(dist, 'index.html');
const outDir = path.join(app, 'node_modules/.prerender');

type Page = { readonly file: string; readonly head: string; readonly root: string };

// Built as the app is, so its class names and image addresses are those of the app's own files.
await build({
  root: app,
  logLevel: 'error',
  build: {
    ssr: true,
    outDir,
    emptyOutDir: true,
    copyPublicDir: false,
    rolldownOptions: { input: { landing: 'src/landing/html.ts', guides: 'src/guides/html.ts' } },
  },
});
const built = async (name: string): Promise<unknown> =>
  import(pathToFileURL(path.join(outDir, `${name}.js`)).href);
const { landingRoot } = (await built('landing')) as { readonly landingRoot: () => string };
const { guidePages, sitemap } = (await built('guides')) as {
  readonly guidePages: () => Promise<readonly Page[]>;
  readonly sitemap: () => string;
};

const page = await readFile(index, 'utf8');
if (!page.includes(ROOT)) throw new Error(`${index} has no empty #root: run vite build first`);
if (!PAGE.test(page)) throw new Error(`${index} has no <!-- page: --> part for a guide's own`);
for (const route of ROUTES) await copyFile(index, path.join(dist, `${route}.html`));
const preloads = (await readdir(path.join(dist, 'assets')))
  .filter((file) => FONTS.test(file))
  .map((file) => `<link rel="preload" href="/assets/${file}" as="font" crossorigin />`);
const shell = page.replace('</head>', `${preloads.join('')}</head>`);
await writeFile(index, shell.replace(ROOT, landingRoot));

await mkdir(path.join(dist, 'guides'), { recursive: true });
for (const { file, head, root } of await guidePages()) {
  const html = shell
    .replace(PAGE, () => head)
    .replace(SCRIPTS, '')
    .replace(ROOT, () => root);
  await writeFile(path.join(dist, file), html);
}
await writeFile(path.join(dist, 'sitemap.xml'), sitemap());
