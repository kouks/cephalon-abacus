import { expect, test } from '@playwright/test';

/** What the app serves before any script runs, as search engines and link previews read it. */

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
