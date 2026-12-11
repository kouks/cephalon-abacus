/** A cell of a wikitable row: its attributes (`colspan="2" style=…`) and its content. */
export type Cell = { readonly attrs: string; readonly content: string };

/** Where a cell's attributes end: the first `|` outside `[[…]]` and `{{…}}`, if any. */
const attrsEnd = (text: string): number => {
  let depth = 0;
  for (let at = 0; at < text.length; at += 1) {
    const pair = text.slice(at, at + 2);
    if (pair === '[[' || pair === '{{') depth += 1;
    if (pair === ']]' || pair === '}}') depth -= 1;
    if (depth === 0 && text[at] === '|') return at;
  }
  return -1;
};

const cellOf = (text: string): Cell => {
  const end = attrsEnd(text);
  const before = end < 0 ? '' : text.slice(0, end);
  const isAttrs = /^\s*[a-z-]+\s*=/.test(before) && !before.includes('[[');
  return isAttrs
    ? { attrs: before.trim(), content: text.slice(end + 1) }
    : { attrs: '', content: text };
};

/**
 * A row's cells, `!` headers left out: each starts a line with `|`, several on one line split by
 * `||`, and runs on over the lines after it (a cell's bullets).
 */
export const cellsOf = (row: string): readonly Cell[] => {
  const cells: string[] = [];
  for (const line of row.split('\n')) {
    if (line.startsWith('|')) cells.push(...line.slice(1).split('||'));
    else if (!line.startsWith('!') && cells.length > 0) cells.push(`${cells.pop() ?? ''}\n${line}`);
  }
  return cells.map(cellOf);
};

/** How many columns a cell spans. */
export const spanOf = ({ attrs }: Cell): number => Number(/colspan="?(\d+)/.exec(attrs)?.[1] ?? 1);

/**
 * Wikitext as the reader sees it: a template its label (`{{D|Heat}}` Heat, `{{WF|Nekros|Nekros's}}`
 * Nekros's), a link its words, no files, tags or bold.
 */
export const plainOf = (text: string): string =>
  text
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/\[\[File:[^\]]*\]\]/g, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]|]*)\]\]/g, '$1')
    .replace(/\{\{[^}|]*\|(?:[^}|]*\|)?([^}|]*)\}\}/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/'{2,}/g, '')
    .replace(/\s+/g, ' ')
    .trim();
