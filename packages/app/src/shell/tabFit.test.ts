import { expect, it } from 'vitest';

import { tabsOver } from './tabFit';

/** A to E, each 100 wide, with this one on screen. */
const tabs = (current?: string) =>
  ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, width: 100, isCurrent: id === current }));

it('shows every tab where they all fit, to the last of the room, with no menu of the rest', () => {
  expect(tabsOver(tabs('a'), { room: 500, more: 90 })).toEqual([]);
});

it('hides the last ones first, leaving room for the menu that has them', () => {
  expect(tabsOver(tabs('a'), { room: 499, more: 90 })).toEqual(['e']);
  expect(tabsOver(tabs('a'), { room: 489, more: 90 })).toEqual(['d', 'e']);
});

it('always shows the one on screen, the others in their order in the room it leaves', () => {
  expect(tabsOver(tabs('e'), { room: 400, more: 90 })).toEqual(['c', 'd']);
  expect(tabsOver(tabs('e'), { room: 50, more: 90 })).toEqual(['a', 'b', 'c', 'd']);
});

it('stops at the first with no room, rather than skip to a narrower one after it', () => {
  const wide = tabs('a').map((tab) => (tab.id === 'b' ? { ...tab, width: 300 } : tab));
  expect(tabsOver(wide, { room: 450, more: 90 })).toEqual(['b', 'c', 'd', 'e']);
});

it('shows what fits with no tab on screen', () => {
  expect(tabsOver(tabs(), { room: 300, more: 90 })).toEqual(['c', 'd', 'e']);
});
