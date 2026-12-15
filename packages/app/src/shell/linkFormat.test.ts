import { expect, it } from 'vitest';

import { DEFAULT_GRAPHS } from '@/sample/layout';
import { comparing } from '@/testing/comparing';

import { COMPARE } from './buildTabs';
import { comparedOnly, formatTwoOf, sharedOf, shownOnly } from './linkFormat';

it('carries on Compare the builds compared alone, numbered from 1, their colours and baseline (ABA-417)', () => {
  const carried = comparedOnly(comparing);
  expect(carried.builds.map(({ id, name, label }) => [id, name, label ?? ''])).toEqual([
    ['1', 'Braton', 'Viral'],
    ['2', 'Soma Prime', ''],
  ]);
  expect(carried).toMatchObject({
    selected: COMPARE,
    nextId: 3,
    compared: { colours: { 1: 1, 2: 2 }, baseline: '2' },
  });
  expect(sharedOf(comparing)).toEqual(carried);
  expect(sharedOf({ ...comparing, selected: '2' })).toEqual(
    shownOnly({ ...comparing, selected: '2' }),
  );
});

it('writes each compared build as it changes the base, which are compared, and Compare (ABA-417)', () => {
  const two = formatTwoOf(comparing, DEFAULT_GRAPHS);
  expect(two).toMatchObject({
    format: 2,
    selected: COMPARE,
    compared: { colours: { 1: 1, 2: 2 }, baseline: '2' },
  });
  expect(two).not.toHaveProperty('build');
  expect('builds' in two && two.builds).toEqual([
    { name: 'Braton', label: 'Viral', build: { weaponId: 'braton' } },
    { id: '2', name: 'Soma Prime', build: { weaponId: 'soma-prime' } },
  ]);
});
