import { must } from '@abacus/data/assert';

/** A guide's front matter and its `# h1` (`content/*.md`), as the build reads them (`markdown.ts`). */
export type Guide = {
  /** Its file's name, and its address: `/guides/<slug>`. */
  readonly slug: string;
  /** Its name in a list of guides, over its blurb. */
  readonly short: string;
  readonly blurb: string;
  /** Its page's title, as search engines show it. */
  readonly title: string;
  readonly description: string;
  /** Its `# h1`. */
  readonly heading: string;
  /** What it was checked against: "Update 45, Hotfix 45.0.5.1". */
  readonly gameVersion: string;
  /** When it last changed, `2026-12-22`: the sitemap's and its JSON-LD's date. */
  readonly updated: string;
  /** The featured build it points at, by name (`featured.json`). */
  readonly build: string;
};

/** A guide's text as HTML, split where its build's card goes, and its `##` sections. */
export type Article = {
  readonly before: string;
  readonly after: string;
  readonly sections: readonly { readonly id: string; readonly title: string }[];
};

/** The order every list of guides gives them in. */
const ORDER = [
  'damage-calculation',
  'critical-hits-headshots-weak-points',
  'status-effects-damage-over-time',
  'enemy-armor-health-level-scaling',
  'dps-and-time-to-kill',
];

const metas = import.meta.glob<Guide>('./content/*.md', { eager: true, import: 'meta' });

/** Each a file of its own, which only a guide's page loads. */
const articles = import.meta.glob<Article>('./content/*.md', {
  query: '?article',
  import: 'default',
});

const fileOf = (slug: string) => `./content/${slug}.md`;

export const GUIDES = ORDER.map((slug) => must(metas[fileOf(slug)], `No guide ${slug}`));

const kept = new Map<string, Article>();

/** A guide's article, kept once loaded. */
export const loadArticle = async (slug: string) => {
  const article = await must(articles[fileOf(slug)], `No guide ${slug}`)();
  kept.set(slug, article);
  return article;
};

/** The article once loaded: at once where the page was made ahead of time (`html.ts`). */
export const keptArticle = (slug: string) => kept.get(slug);
