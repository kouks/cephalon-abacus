import { describe, expect, it } from 'vitest';

import { FEATURED_BUILDS } from '@/landing/featuredBuilds';

import { GUIDES, loadArticle } from './guides';

const files = import.meta.glob('./content/*.md');

describe('the guides (ABA-651)', () => {
  it('are every file in content/, each at the address its name gives', () => {
    expect(GUIDES.map(({ slug }) => `./content/${slug}.md`).sort()).toEqual(
      Object.keys(files).sort(),
    );
  });

  it('each point at a featured build', () => {
    const featured = FEATURED_BUILDS.map(({ name }) => name);
    for (const { build } of GUIDES) expect(featured).toContain(build);
  });

  it('link only guides there are, among themselves', async () => {
    const slugs = GUIDES.map(({ slug }) => slug);
    for (const { slug } of GUIDES) {
      const { before, after, sections } = await loadArticle(slug);
      const links = [...`${before}${after}`.matchAll(/href="\/guides\/([^"#]*)/g)];
      for (const [, linked] of links) expect(slugs).toContain(linked);
      expect(sections.length).toBeGreaterThan(2);
      for (const { id } of sections) expect(`${before}${after}`).toContain(`<h2 id="${id}">`);
    }
  });

  it('read their h1 and keep their text whole either side of the build’s card', async () => {
    const [damage] = GUIDES;
    expect(damage?.heading).toBe('How Warframe calculates damage, step by step');
    const { before, after } = await loadArticle('damage-calculation');
    expect(before).not.toContain('<h1');
    expect(before).toMatch(
      /open the Corecracker build from the front page and click any hit\.<\/p>\n$/,
    );
    expect(after).toMatch(/^<h2 id="sources">Sources<\/h2>/);
  });
});
