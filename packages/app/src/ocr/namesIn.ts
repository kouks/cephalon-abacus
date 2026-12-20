import { must } from '@abacus/data/assert';

import { distance, isWordOf, lettersOf, misreadOf } from './closest';
import type { ReadWord } from './words';

/** A name found among the words read: where it is, and whether every word read letter for letter. */
export type Found<Item> = {
  readonly item: Item;
  readonly isExact: boolean;
  readonly x: number;
  readonly y: number;
  readonly height: number;
};

type Token = ReadWord & { readonly letters: string; readonly at: number };

/** A name's words, as OCR reads them: apart at a hyphen too, where a riven's name wraps (ABA-354). */
export const nameWords = (name: string) =>
  name
    .split(/[\s-]+/u)
    .map(lettersOf)
    .filter(Boolean);

const mean = (values: readonly number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

/**
 * Where a name's next word lies: on the line, to the right of the last, or wrapped under it,
 * centred as the arsenal centres a name, not under another card's.
 */
const isAfter = (chosen: readonly Token[], next: Token) => {
  const last = must(chosen.at(-1), 'A name starts with a word');
  const { height } = must(chosen[0], 'A name starts with a word');
  const [down, right] = [next.y - last.y, next.x - last.x];
  const sameLine = Math.abs(down) <= height / 2 && right > 0 && right <= height * 8;
  const centre = mean(chosen.filter(({ y }) => Math.abs(y - last.y) <= height / 2).map((t) => t.x));
  const under = down > height / 2 && down <= height * 2.5;
  return sameLine || (under && Math.abs(next.x - centre) <= height * 4);
};

/** How far a name's words are apart, each from the last. */
const spanOf = (chosen: readonly Token[]) =>
  chosen.reduce((sum, { x, y }, at) => {
    const last = chosen[at - 1];
    return last === undefined ? sum : sum + Math.hypot(x - last.x, y - last.y);
  }, 0);

/** Whether the words together are the name, a letter in five off at most: "ConA mite" isn't Coda Mire. */
const isNear = (chosen: readonly Token[], words: readonly string[]) => {
  const off = chosen.reduce((sum, { letters }, at) => sum + distance(letters, words[at] ?? ''), 0);
  return off <= misreadOf(words.join('').length);
};

/**
 * The words read that spell a name, each unused, the rest after the first: of several that do, the
 * closest together, so a "Primed" isn't taken from the card above (ABA-354).
 */
const spelt = (words: readonly string[], tokens: readonly Token[], used: ReadonlySet<number>) => {
  const [head, ...rest] = words;
  const unused = tokens.filter(({ at }) => !used.has(at));
  const all = unused.flatMap((first) => {
    if (!isWordOf(first.letters, head ?? '')) return [];
    const chosen = [first];
    for (const word of rest) {
      const next = unused.find(
        (t) => !chosen.includes(t) && isAfter(chosen, t) && isWordOf(t.letters, word),
      );
      if (next === undefined) return [];
      chosen.push(next);
    }
    return isNear(chosen, words) ? [chosen] : [];
  });
  return all.sort((a, b) => spanOf(a) - spanOf(b))[0];
};

/**
 * The names of a list found among the words OCR read, wherever they are and however they wrap
 * (ABA-109): the longest first, each word used once, so "Primed Target Cracker" takes its words
 * before "Target Cracker" can.
 */
export const namesIn = <Item extends { readonly name: string }>(
  read: readonly ReadWord[],
  items: readonly Item[],
): readonly Found<Item>[] => {
  const tokens = read
    .map((word, at) => ({ ...word, letters: lettersOf(word.text), at }))
    .filter(({ letters }) => letters !== '');
  const named = items
    .map((item) => ({ item, words: nameWords(item.name) }))
    .filter(({ words }) => words.length > 0)
    .sort(
      (a, b) =>
        b.words.length - a.words.length || b.words.join('').length - a.words.join('').length,
    );
  const used = new Set<number>();
  return named.flatMap(({ item, words }) => {
    const chosen = spelt(words, tokens, used);
    if (chosen === undefined) return [];
    for (const token of chosen) used.add(token.at);
    const isExact = chosen.every((token, at) => token.letters === words[at]);
    // Each word by its letters, so that a line's middle is its own and not its longest word's side.
    const x = mean(chosen.flatMap((token) => Array.from(token.letters, () => token.x)));
    return [{ item, isExact, x, y: mean(chosen.map((t) => t.y)), height: chosen[0]?.height ?? 0 }];
  });
};
