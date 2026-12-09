import { expect, it } from 'vitest';

import { library } from '@/testing/library';

import { namesIn, wordsOf } from './names';

it('names an id from the library, or in words where it has none', () => {
  const nameOf = namesIn(library);
  expect(nameOf('serration')).toBe('Serration');
  expect(nameOf('neutral-dummy')).toBe('Neutral dummy');
  expect(wordsOf('')).toBe('');
});
