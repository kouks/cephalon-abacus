import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { type Build, type Builds, DEFAULT_BUILDS, duplicateBuild, removeBuild } from './builds';
import { comparedOf } from './compared';
import {
  addComparison,
  comparingIn,
  comparisonsOf,
  duplicateComparison,
  labelComparison,
  removeComparison,
  shownComparisonName,
  withComparedBuilds,
  withShownBaseline,
} from './comparisons';

const buildOf = (id: string): Build => ({
  ...must(DEFAULT_BUILDS.builds[0], 'a default build'),
  id,
});

const stateOf = (count: number): Builds => ({
  ...DEFAULT_BUILDS,
  builds: Array.from({ length: count }, (_, i) => buildOf(String(i + 1))),
  nextId: count + 1,
});

const idsIn = (state: Builds, id: string) => {
  const comparison = must(
    comparisonsOf(state).find((each) => each.id === id),
    `comparison ${id}`,
  );
  return comparedOf(comparingIn(state, comparison)).map(({ build }) => build.id);
};

describe('comparisons (ABA-486)', () => {
  it('are added on screen, each with an id of its own, and a new build joins none', () => {
    const one = addComparison(stateOf(3), ['1', '2']);
    expect(one).toMatchObject({ selected: 'c4', nextId: 5 });
    const two = addComparison(one, ['2', '3']);
    expect(comparisonsOf(two).map(({ id }) => id)).toEqual(['c4', 'c5']);
    expect(two.selected).toBe('c5');
    expect(idsIn(duplicateBuild(two, '1'), 'c4')).toEqual(['1', '2']);
  });

  it('are labelled, copied, changed and removed', () => {
    const one = labelComparison(addComparison(stateOf(3), ['1', '2']), 'c4', ' Crit ');
    expect(shownComparisonName(one)).toBe('A · Compare · Crit');
    const copy = duplicateComparison(one, 'c4');
    expect(comparisonsOf(copy)[1]).toEqual({ ...comparisonsOf(one)[0], id: 'c5' });
    expect(shownComparisonName(copy)).toBe('B · Compare · Crit');
    const changed = withComparedBuilds(copy, 'c4', ['2', '3']);
    expect(comparisonsOf(changed)[0]?.compared.colours).toEqual({ 2: 1, 3: 0 });
    const removed = removeComparison(changed, 'c5');
    expect(comparisonsOf(removed).map(({ id }) => id)).toEqual(['c4']);
    expect(removed.selected).toBe('1');
    expect(removeComparison({ ...changed, selected: '2' }, 'c5').selected).toBe('2');
  });

  it('lose a build removed, and take the next where one is left', () => {
    const one = addComparison(stateOf(4), ['1', '2']);
    expect(idsIn(removeBuild(one, '1'), 'c5')).toEqual(['2', '3']);
    expect(idsIn(removeBuild(addComparison(stateOf(4), ['1', '2', '3']), '1'), 'c5')).toEqual([
      '2',
      '3',
    ]);
  });

  it('move the baseline of the one on screen alone', () => {
    const two = addComparison(addComparison(stateOf(3), ['1', '2']), ['1', '2']);
    const picked = withShownBaseline(two, '2');
    expect(comparisonsOf(picked).map(({ compared }) => compared.baseline)).toEqual([
      undefined,
      '2',
    ]);
    expect(withShownBaseline({ ...two, selected: '1' }, '2')).toEqual({ ...two, selected: '1' });
  });
});
