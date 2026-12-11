import { describe, expect, it } from 'vitest';

import {
  CUSTOM,
  DEFAULT_GRAPHS,
  type Graph,
  movedDown,
  movedUp,
  templatesFor,
  withChanged,
  withGraph,
  withSeries,
} from './layout';

const ids = (graphs: readonly Graph[]) => graphs.map(({ id }) => id);

describe('the sample run’s layout', () => {
  it('starts with damage and DoT by status', () => {
    expect(ids(DEFAULT_GRAPHS)).toEqual(['damage', 'dot']);
    expect(DEFAULT_GRAPHS[0]?.series).toEqual(['crits', 'health']);
  });

  it('gives each graph the player puts together an id of its own', () => {
    const twice = withGraph(withGraph(DEFAULT_GRAPHS, CUSTOM), CUSTOM);
    expect(ids(twice)).toEqual(['damage', 'dot', 'custom', 'custom-2']);
  });

  it('moves a graph up or down, and the top one nowhere up, the bottom one nowhere down', () => {
    expect(ids(movedUp(DEFAULT_GRAPHS, 'dot'))).toEqual(['dot', 'damage']);
    expect(ids(movedDown(DEFAULT_GRAPHS, 'damage'))).toEqual(['dot', 'damage']);
    expect(movedUp(DEFAULT_GRAPHS, 'damage')).toBe(DEFAULT_GRAPHS);
    expect(movedDown(DEFAULT_GRAPHS, 'dot')).toBe(DEFAULT_GRAPHS);
  });

  it('changes one graph alone', () => {
    const renamed = withChanged(DEFAULT_GRAPHS, 'dot', (graph) => ({ ...graph, title: 'Mine' }));
    expect(renamed.map(({ title }) => title)).toEqual(['Damage', 'Mine']);
  });

  it('splits direct damage one way at a time: by crit tier, or by damage type', () => {
    expect(withSeries(['crits', 'health'], 'types', true)).toEqual(['health', 'types']);
    expect(withSeries(['types', 'dot'], 'crits', true)).toEqual(['dot', 'crits']);
    expect(withSeries(['crits', 'health'], 'health', false)).toEqual(['crits']);
  });

  it('offers the templates that draw what the run has', () => {
    expect(ids(templatesFor(['crits', 'types', 'dot', 'health']))).toEqual([
      'damage',
      'dot',
      'types',
      'layers',
    ]);
    expect(ids(templatesFor(['dot']))).toEqual(['dot']);
  });
});
