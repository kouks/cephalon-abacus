import { readdirSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from '@playwright/test';

/** What the app serves before any script runs, as search engines and link previews read it. */

/** The guides' addresses, by their files' names. */
const GUIDES = readdirSync(
  path.resolve(import.meta.dirname, '../../packages/app/src/guides/content'),
)
  .filter((file) => file.endsWith('.md'))
  .map((file) => `/guides/${file.replace(/\.md$/, '')}`);

/** The content of the page's meta tag of that name or property. */
const metaIn = (html: string, name: string) =>
  new RegExp(`<meta\\s+(?:name|property)="${name}"\\s+content="([^"]*)"`).exec(html)?.[1] ?? '';

test('says what the app is in its title and description (ABA-650)', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain(
    '<title>Warframe DPS Calculator &amp; Damage Simulator – Cephalon Abacus</title>',
  );
  // Google cuts a description off at about 160 characters.
  expect(metaIn(html, 'description')).toMatch(/^Simulate a Warframe build.{60,135}$/);
});

test('gives a link to a shared build a card, its image of the size it says (ABA-650)', async ({
  request,
}) => {
  const html = await (await request.get('/share')).text();
  expect(metaIn(html, 'og:title')).not.toBe('');
  expect(metaIn(html, 'og:description')).toBe(metaIn(html, 'description'));
  const image = await request.get(new URL(metaIn(html, 'og:image')).pathname);
  expect(image.headers()['content-type']).toBe('image/png');
  // A PNG's width and height, in its header.
  const bytes = await image.body();
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)].map(String)).toEqual([
    metaIn(html, 'og:image:width'),
    metaIn(html, 'og:image:height'),
  ]);
});

test('has the landing page’s words and links in its HTML, and no other route has (ABA-653)', async ({
  request,
}) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('that shows every factor</h1>');
  expect(html).toContain('DPS and time to kill, simulated</h3>');
  expect(html).toMatch(/<h3[^>]*><a [^>]*href="\/share#/);
  for (const route of ['/build', '/share', '/debug', '/404']) {
    expect(await (await request.get(route)).text()).toContain('<div id="root"></div>');
  }
});

test('keeps the page as served until the live one can open as it is (ABA-653)', async ({
  page,
}) => {
  const { promise: held, resolve: release } = Promise.withResolvers<undefined>();
  await page.route('**/engine.worker*', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  // The scripts are in and wait for the engine: the press is kept for the live page.
  await page.waitForLoadState('load');
  const heading = page.getByRole('heading', { level: 1 });
  const top = await heading.boundingBox();
  await page.getByRole('button', { name: 'Create your first build' }).first().click();
  await expect(page.getByRole('dialog')).toBeHidden();
  release(undefined);
  await expect(page.getByRole('dialog', { name: 'Add build' })).toBeVisible();
  // Behind the dialog, which hides it from the roles.
  expect(await page.locator('h1').boundingBox()).toEqual(top);
});

test('gives search engines one address, a sitemap of it and what it is (ABA-654)', async ({
  request,
}) => {
  const html = await (await request.get('/')).text();
  const address = /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1];
  expect(address).toBe('https://abacus.idalon.com/');
  const robots = await request.get('/robots.txt');
  expect(robots.headers()['content-type']).toContain('text/plain');
  expect(await robots.text()).toContain(`Sitemap: ${String(address)}sitemap.xml`);
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.headers()['content-type']).toContain('xml');
  expect(await sitemap.text()).toContain(`<loc>${String(address)}</loc>`);
  const data = /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)?.[1] ?? '';
  expect(JSON.parse(data)).toMatchObject({
    '@graph': [
      { '@type': 'WebSite', url: address },
      { '@type': 'WebApplication', url: address },
    ],
  });
});

/** What a page says of itself to search engines: its title, description, address and JSON-LD. */
const headIn = (html: string) => ({
  title: /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? '',
  description: metaIn(html, 'description'),
  address: /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1],
  url: metaIn(html, 'og:url'),
  data: JSON.parse(
    /<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)?.[1] ?? '{}',
  ) as unknown,
});

test('serves each guide whole, with a head of its own, linked from the landing page and the sitemap (ABA-651)', async ({
  request,
}) => {
  const landing = await (await request.get('/')).text();
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(GUIDES).toHaveLength(5);
  for (const guide of ['/guides', ...GUIDES]) {
    const address = `https://abacus.idalon.com${guide}`;
    expect(sitemap).toContain(`<loc>${address}</loc>`);
    const html = await (await request.get(guide)).text();
    expect(html).toMatch(/<h1[^>]*>[^<]+<\/h1>/);
    expect(html).not.toContain('<script type="module"');
    const head = headIn(html);
    expect(head.title).toMatch(/^[^<]{10,} – Cephalon Abacus$/);
    expect(head.description).toMatch(/^.{100,160}$/);
    expect([head.address, head.url]).toEqual([address, address]);
    const last =
      guide === '/guides' ? [] : [{ '@type': 'Article', dateModified: expect.any(String) }];
    expect(head.data).toMatchObject({ '@graph': [...last, { '@type': 'BreadcrumbList' }] });
  }
  for (const guide of GUIDES) {
    expect(landing).toContain(`href="${guide}"`);
    expect(await (await request.get(guide)).text()).toMatch(/<h2 id="[^"]+">/);
  }
});
