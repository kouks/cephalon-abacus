import { expect, it } from 'vitest';

import { library } from '@/testing/library';

import { codeOf, libraryIds } from './ids';

/** More rivens than a link carries: one a build, on a comparison of six. */
const MOST_RIVENS = 64;

// Where a new id takes another's code, leave the new one out of `libraryIds`: a link then spells it
// out, and those shared before still read the old one.
it('gives every id of the library a code of its own, none a link’s riven takes', () => {
  const ids = [...new Set(libraryIds(library))];
  const byCode = Map.groupBy(ids, codeOf);
  expect(ids.length).toBeGreaterThan(2000);
  expect([...byCode.values()].filter((sharing) => sharing.length > 1)).toEqual([]);
  expect(Math.min(...byCode.keys())).toBeGreaterThan(MOST_RIVENS);
});
