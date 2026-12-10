import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { library } from '@/testing/library';

import { modifierWords } from './modifiers';

const wordsOf = (id: string) => modifierWords(must(library.modules.get(id), id));

it('says what each mission modifier does to the damage the enemy takes', () => {
  expect(wordsOf('guardian-eximus-ward')).toBe('90% damage reduction');
  expect(wordsOf('bold-venture')).toBe('+15% damage taken');
  expect(wordsOf('entropic-eximus')).toBe(
    '90% damage reduction from primary and secondary weapons',
  );
});
