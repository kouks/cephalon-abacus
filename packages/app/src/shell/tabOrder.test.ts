import { describe, expect, it } from 'vitest';

import { addBuild, DEFAULT_BUILDS } from './builds';
import { addComparison, comparisonsOf } from './comparisons';
import { movedIn, moveTab } from './tabOrder';
import { weaponOf } from '@/testing/library';

const ids = (list: readonly { readonly id: string }[]) => list.map(({ id }) => id).join('');

describe('movedIn (ABA-489)', () => {
  const five = ['A', 'B', 'C', 'D', 'E'].map((id) => ({ id }));

  it('puts E in C’s place, C and D one along', () => {
    expect(ids(movedIn(five, 'E', 'C'))).toBe('ABECD');
  });

  it('puts B in D’s place, C and D one back', () => {
    expect(ids(movedIn(five, 'B', 'D'))).toBe('ACDBE');
  });

  it('moves one place either way, as the menu does', () => {
    expect(ids(movedIn(five, 'C', 'B'))).toBe('ACBDE');
    expect(ids(movedIn(five, 'C', 'D'))).toBe('ABDCE');
  });

  it('leaves the list where either isn’t in it', () => {
    expect(movedIn(five, 'X', 'C')).toBe(five);
    expect(movedIn(five, 'C', 'X')).toBe(five);
  });
});

describe('moveTab (ABA-489)', () => {
  const three = addBuild(addBuild(DEFAULT_BUILDS, weaponOf('braton')), weaponOf('laetum'));
  const comparing = addComparison(addComparison(three, ['1', '2']), ['2', '3']);

  it('moves a build among the builds, the comparisons naming the same builds', () => {
    const moved = moveTab(comparing, '3', '1');
    expect(ids(moved.builds)).toBe('312');
    expect(comparisonsOf(moved)).toBe(comparisonsOf(comparing));
  });

  it('moves a comparison among the comparisons, the builds as they were', () => {
    const moved = moveTab(comparing, 'c5', 'c4');
    expect(ids(comparisonsOf(moved))).toBe('c5c4');
    expect(moved.builds).toBe(comparing.builds);
  });

  it('moves no build onto a comparison', () => {
    expect(moveTab(comparing, '1', 'c4').builds).toBe(comparing.builds);
  });
});
