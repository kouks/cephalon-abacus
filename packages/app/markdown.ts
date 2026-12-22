import { Marked, type MarkedToken, type Tokens } from 'marked';
import type { Plugin } from 'vite';

/** What a guide's front matter must give (`src/guides/guides.ts`). */
const KEYS = ['slug', 'short', 'blurb', 'title', 'description', 'gameVersion', 'updated', 'build'];

const FRONT = /^---\n([\s\S]*?)\n---\n/;

const LINE = /^(\w+): (.*)$/;

/** A heading's id, as GitHub makes it: "The chain for one hit" is `the-chain-for-one-hit`. */
const idOf = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');

const marked = new Marked({
  renderer: {
    heading({ tokens, depth, text }) {
      return `<h${String(depth)} id="${idOf(text)}">${this.parser.parseInline(tokens)}</h${String(depth)}>\n`;
    },
  },
});

/** Its `key: value` lines, a value in double quotes a JSON string, and its `# h1`, as `heading`. */
const metaOf = (file: string, id: string): Record<string, string> => {
  const lines = (FRONT.exec(file)?.[1] ?? '').split('\n').map((line) => LINE.exec(line) ?? []);
  const meta: Record<string, string> = Object.fromEntries(
    lines.map(([, key = '', value = '']) => [
      key,
      value.startsWith('"') ? String(JSON.parse(value)) : value,
    ]),
  );
  const missing = KEYS.filter((key) => !meta[key]);
  if (missing.length > 0) throw new Error(`${id} has no ${missing.join(', ')}`);
  const heading = /^# (.+)$/m.exec(file)?.[1];
  if (heading === undefined) throw new Error(`${id} has no # heading`);
  return { ...meta, heading };
};

/** A formula wider than the column scrolls, so the keyboard reaches it too. */
const htmlOf = (tokens: MarkedToken[]) =>
  marked.parser(tokens).replaceAll('<pre>', '<pre tabindex="0">');

const isHeading = (token: MarkedToken, depth: number): token is Tokens.Heading =>
  token.type === 'heading' && token.depth === depth;

/**
 * Its text as HTML, but for its `# h1`, which the page sets itself, split after the paragraph that
 * names its build, where the page puts the build's card, and its `##` sections, for the side list.
 */
const articleOf = (file: string, id: string, build: string) => {
  // With no extensions, the lexer gives marked's own tokens alone.
  const tokens = (marked.lexer(file.replace(FRONT, '')) as MarkedToken[]).filter(
    (token) => !isHeading(token, 1),
  );
  const at = tokens.findIndex(
    ({ type, raw }) =>
      type === 'paragraph' && raw.includes(`the ${build} build from the front page`),
  );
  if (at < 0) throw new Error(`${id} has no paragraph naming the ${build} build`);
  return {
    before: htmlOf(tokens.slice(0, at + 1)),
    after: htmlOf(tokens.slice(at + 1)),
    sections: tokens
      .filter((token) => isHeading(token, 2))
      .map(({ text }) => ({ id: idOf(text), title: text })),
  };
};

/**
 * The guides' Markdown, made into modules at build time, so no parser ships (ABA-651): `x.md`
 * exports its front matter as `meta`; `x.md?article` its text as HTML, by default.
 */
export const guides = (): Plugin => ({
  name: 'abacus:guides',
  enforce: 'pre',
  transform(file, id) {
    const [path = '', query = ''] = id.split('?');
    if (!path.endsWith('.md')) return null;
    const meta = metaOf(file, path);
    return new URLSearchParams(query).has('article')
      ? `export default ${JSON.stringify(articleOf(file, path, meta['build'] ?? ''))};`
      : `export const meta = ${JSON.stringify(meta)};`;
  },
});
