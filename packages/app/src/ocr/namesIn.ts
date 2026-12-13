import { must } from '@abacus/data/assert';

import { isWordOf, lettersOf } from './closest';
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

/** The words read that spell a name, each unused, the first anywhere and the rest after it. */
const spelt = (words: readonly string[], tokens: readonly Token[], used: ReadonlySet<number>) => {
  const [head, ...rest] = words;
  for (const first of tokens.filter((t) => !used.has(t.at) && isWordOf(t.letters, head ?? ''))) {
    const chosen = [first];
    for (const word of rest) {
      const next = tokens.find(
        (t) =>
          !used.has(t.at) && !chosen.includes(t) && isAfter(chosen, t) && isWordOf(t.letters, word),
      );
      if (next === undefined) break;
      chosen.push(next);
    }
    if (chosen.length === words.length) return chosen;
  }
  return undefined;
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
    .map((item) => ({ item, words: item.name.split(/\s+/u).map(lettersOf).filter(Boolean) }))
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
    const [x, y] = [mean(chosen.map((t) => t.x)), mean(chosen.map((t) => t.y))];
    return [{ item, isExact, x, y, height: chosen[0]?.height ?? 0 }];
  });
};
