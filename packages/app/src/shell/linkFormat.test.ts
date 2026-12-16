import { expect, it } from 'vitest';

import { DEFAULT_GRAPHS } from '@/sample/layout';
import { comparing, comparingCarried } from '@/testing/comparing';

import { archiveTab } from './archive';
import { COMPARE } from './buildTabs';
import { formatTwoOf, sharedOf, shownOnly } from './linkFormat';

it('carries on a comparison its builds alone, numbered from 1, their colours and baseline (ABA-417)', () => {
  const carried = comparingCarried;
  expect(carried.builds.map(({ id, name, label }) => [id, name, label ?? ''])).toEqual([
    ['1', 'Braton', 'Viral'],
    ['2', 'Soma Prime', ''],
  ]);
  expect(carried).toMatchObject({
    selected: 'c3',
    nextId: 4,
    comparisons: [{ id: 'c3', compared: { colours: { 1: 0, 2: 1 }, baseline: '2' } }],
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
    compared: { colours: { 1: 0, 2: 1 }, baseline: '2' },
  });
  expect(two).not.toHaveProperty('build');
  expect('builds' in two && two.builds).toEqual([
    { name: 'Braton', label: 'Viral', build: { weaponId: 'braton' } },
    { id: '2', name: 'Soma Prime', build: { weaponId: 'soma-prime' } },
  ]);
});

it('carries none of what is archived, nor which (ABA-490)', () => {
  const archived = archiveTab(comparing, '1');
  expect(archived.archived).toEqual(['1']);
  expect(sharedOf(archived)).not.toHaveProperty('archived');
  expect(sharedOf({ ...archived, selected: '3' })).not.toHaveProperty('archived');
});
