import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';

import { App } from '@/App/App';
import { engineNow } from '@/testing/engine';

import { type Guide, GUIDES, loadArticle } from './guides';

const SITE = 'https://abacus.idalon.com';

/** A page of the guides as the build writes it: its file, its own part of `<head>`, its `#root`. */
export type GuidePage = { readonly file: string; readonly head: string; readonly root: string };

type Head = {
  readonly path: string;
  readonly title: string;
  readonly description: string;
  readonly type: 'website' | 'article';
  /** Its JSON-LD. */
  readonly graph: readonly object[];
};

const INDEX = {
  path: '/guides',
  title: 'Warframe damage guides',
  description:
    'How Warframe works out damage, step by step: the damage formula, crits and weak points, status effects, enemy armor and level scaling, DPS and time to kill.',
};

const rootAt = (path: string) =>
  `<div id="root">${renderToStaticMarkup(
    createElement(
      MemoryRouter,
      { initialEntries: [path] },
      createElement(App, { engine: engineNow }),
    ),
  )}</div>`;

/** Text safe in an attribute or an element, and JSON safe in a script. */
const escaped = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

const json = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c');

/** What stands in `index.html`'s page part: its title, description, address, card and JSON-LD. */
const headOf = ({ path, title, description, type, graph }: Head) =>
  [
    `<title>${escaped(title)} – Cephalon Abacus</title>`,
    `<meta name="description" content="${escaped(description)}" />`,
    `<link rel="canonical" href="${SITE}${path}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:title" content="${escaped(title)}" />`,
    `<meta property="og:description" content="${escaped(description)}" />`,
    `<meta property="og:url" content="${SITE}${path}" />`,
    `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': graph })}</script>`,
  ].join('\n    ');

/** The way from the landing page to a page, each step a name and a path. */
const crumbs = (...steps: readonly (readonly [string, string])[]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: steps.map(([name, path], at) => ({
    '@type': 'ListItem',
    position: at + 1,
    name,
    item: `${SITE}${path}`,
  })),
});

const HOME = ['Home', '/'] as const;

const TO_INDEX = ['Guides', INDEX.path] as const;

const guideHead = ({ slug, short, title, description, updated }: Guide) => {
  const path = `${INDEX.path}/${slug}`;
  const article = {
    '@type': 'Article',
    headline: title,
    description,
    dateModified: updated,
    image: `${SITE}/preview.png`,
    publisher: { '@type': 'Organization', name: 'Cephalon Abacus', url: `${SITE}/` },
  };
  return headOf({
    path,
    title,
    description,
    type: 'article',
    graph: [article, crumbs(HOME, TO_INDEX, [short, path])],
  });
};

/**
 * The guides' page and each guide's, with its article in, for the build to write
 * (`tools/app/prerender.ts`, ABA-651).
 */
export const guidePages = async (): Promise<readonly GuidePage[]> => {
  await Promise.all(GUIDES.map(({ slug }) => loadArticle(slug)));
  return [
    {
      file: 'guides.html',
      head: headOf({ ...INDEX, type: 'website', graph: [crumbs(HOME, TO_INDEX)] }),
      root: rootAt(INDEX.path),
    },
    ...GUIDES.map((guide) => ({
      file: `guides/${guide.slug}.html`,
      head: guideHead(guide),
      root: rootAt(`${INDEX.path}/${guide.slug}`),
    })),
  ];
};

const entry = (path: string, updated?: string) =>
  `  <url>\n    <loc>${SITE}${path}</loc>\n${updated === undefined ? '' : `    <lastmod>${updated}</lastmod>\n`}  </url>`;

/** The sitemap: the landing page, the guides' page and each guide, with when it last changed. */
export const sitemap = () =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    entry('/'),
    entry(
      INDEX.path,
      GUIDES.map(({ updated }) => updated)
        .sort()
        .at(-1),
    ),
    ...GUIDES.map(({ slug, updated }) => entry(`${INDEX.path}/${slug}`, updated)),
    '</urlset>',
    '',
  ].join('\n');
