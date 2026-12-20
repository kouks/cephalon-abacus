import { expect, it } from 'vitest';

import { fnv1a } from '@abacus/data/riven/rivenId';

import { KEYS, VALUES } from './words';

/** Both lists as they were first shared (ABA-617). Words added since come after these, unchecked. */
const SHARED = [
  { list: 'KEYS', words: KEYS, count: 167, sum: 1197707958 },
  { list: 'VALUES', words: VALUES, count: 144, sum: 3979472721 },
];

it.each(SHARED)(
  'keeps $list as shared links read them: only its end may grow',
  ({ words, count, sum }) => {
    expect(fnv1a(JSON.stringify(words.slice(0, count)))).toBe(sum);
  },
);

it.each(SHARED)('has each of $list once', ({ words }) => {
  const texts = words.map((word) => JSON.stringify(word));
  expect(texts.filter((text, at) => texts.indexOf(text) !== at)).toEqual([]);
});
