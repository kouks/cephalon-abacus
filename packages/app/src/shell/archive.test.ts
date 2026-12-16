import { describe, expect, it } from 'vitest';

import { weaponOf } from '@/testing/library';

import { archiveTab, archivedOf, openTab, ordered, restoreTab, shownBuilds } from './archive';
import { addBuild, DEFAULT_BUILDS, duplicateBuild, removeBuild } from './builds';
import { addComparison, comparisonsOf } from './comparisons';
import { moveTab } from './tabOrder';

const ids = (list: readonly { readonly id: string }[]) => list.map(({ id }) => id).join(' ');

/** Felarx, Braton and Laetum, 1 to 3, and comparisons of the first two and the last two. */
const three = addComparison(
  addComparison(addBuild(addBuild(DEFAULT_BUILDS, weaponOf('braton')), weaponOf('laetum')), [
    '1',
    '2',
  ]),
  ['2', '3'],
);

describe('ordered (ABA-490)', () => {
  it('puts the archived after the others, each in its order', () => {
    const list = ['1', '2', '3', '4'].map((id) => ({ id }));
    expect(ids(ordered(list, ['3', '1']))).toBe('2 4 1 3');
  });
});

describe('archiveTab and restoreTab (ABA-490)', () => {
  it('archives a build after the others, the first shown on screen where it was', () => {
    const archived = archiveTab({ ...three, selected: '1' }, '1');
    expect(ids(archived.builds)).toBe('2 3 1');
    expect(archivedOf(archived)).toEqual(['1']);
    expect(archived.selected).toBe('2');
  });

  it('leaves the tab on screen where another was archived', () => {
    expect(archiveTab(three, '1').selected).toBe(three.selected);
  });

  it('archives a comparison after the others, its builds left', () => {
    const archived = archiveTab(three, 'c4');
    expect(ids(comparisonsOf(archived))).toBe('c5 c4');
    expect(ids(archived.builds)).toBe('1 2 3');
  });

  it('keeps the last build shown, as the last build is kept', () => {
    const two = archiveTab(archiveTab(three, '1'), '2');
    expect(ids(shownBuilds(two))).toBe('3');
    expect(archiveTab(two, '3')).toBe(two);
    expect(archiveTab(DEFAULT_BUILDS, '1')).toBe(DEFAULT_BUILDS);
  });

  it('archives the latest first, and restores one as the last tab shown', () => {
    const archived = archiveTab(archiveTab(three, '1'), '2');
    expect(ids(archived.builds)).toBe('3 2 1');
    const restored = restoreTab(archived, '1');
    expect(ids(restored.builds)).toBe('3 1 2');
    expect(archivedOf(restored)).toEqual(['2']);
    expect(archivedOf(restoreTab(restored, '2'))).toEqual([]);
  });

  it('adds and copies builds and comparisons before those archived', () => {
    const archived = archiveTab(archiveTab(three, '3'), 'c4');
    expect(ids(addBuild(archived, weaponOf('soma')).builds)).toBe('1 2 6 3');
    const copy = duplicateBuild(archived, '3');
    expect(ids(copy.builds)).toBe('1 2 6 3');
    expect(ids(shownBuilds(copy))).toBe('1 2 6');
    expect(ids(comparisonsOf(addComparison(archived, ['1', '2'])))).toBe('c5 c6 c4');
  });

  it('moves no tab to or from the archive’s places', () => {
    const archived = archiveTab(three, '3');
    expect(moveTab(archived, '1', '3')).toBe(archived);
    expect(moveTab(archived, '3', '1')).toBe(archived);
  });

  it('opens the first build shown where the one on screen is removed', () => {
    const archived = archiveTab(three, '1');
    expect(removeBuild({ ...archived, selected: '2' }, '2').selected).toBe('3');
  });
});

describe('openTab (ABA-501)', () => {
  it('restores what is archived, the last of its kind, and puts it on screen', () => {
    const opened = openTab(archiveTab(archiveTab(three, '1'), 'c4'), '1');
    expect(ids(opened.builds)).toBe('2 3 1');
    expect(archivedOf(opened)).toEqual(['c4']);
    expect(opened.selected).toBe('1');
    expect(archivedOf(openTab(archiveTab(three, 'c4'), 'c4'))).toEqual([]);
  });

  it('puts a shown tab on screen and leaves the archive be', () => {
    const archived = archiveTab(three, '1');
    expect(openTab(archived, '3')).toEqual({ ...archived, selected: '3' });
  });
});
