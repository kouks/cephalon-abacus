import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import {
  addableOf,
  DEFAULT_GRAPHS,
  type Graph,
  movedUp,
  TEMPLATES,
  templatesFor,
  withChanged,
  withGraph,
} from './layout';

const template = (id: string) =>
  must(
    TEMPLATES.find((each) => each.id === id),
    `No ${id}`,
  );
const ids = (graphs: readonly Graph[]) => graphs.map(({ id }) => id);

describe('the sample run’s layout', () => {
  it('starts with damage, buffs and enemy debuffs', () => {
    expect(ids(DEFAULT_GRAPHS)).toEqual(['damage', 'buffs', 'debuffs']);
    expect(DEFAULT_GRAPHS[0]?.series).toEqual(['crits', 'dot', 'health']);
  });

  it('gives a template added twice an id of its own', () => {
    const once = withGraph(DEFAULT_GRAPHS, template('custom'));
    const twice = withGraph(withGraph(once, template('custom')), template('damage'));
    expect(ids(twice)).toEqual(['damage', 'buffs', 'debuffs', 'custom', 'custom-2', 'damage-2']);
  });

  it('moves a graph above the one before it, and the top one nowhere', () => {
    expect(ids(movedUp(DEFAULT_GRAPHS, 'debuffs'))).toEqual(['damage', 'debuffs', 'buffs']);
    expect(movedUp(DEFAULT_GRAPHS, 'damage')).toBe(DEFAULT_GRAPHS);
  });

  it('changes one graph alone', () => {
    const renamed = withChanged(DEFAULT_GRAPHS, 'buffs', (graph) => ({ ...graph, title: 'Mine' }));
    expect(renamed.map(({ title }) => title)).toEqual(['Damage', 'Mine', 'Enemy debuffs']);
  });

  it('adds only what the run has, not on the graph yet, and one split of direct damage', () => {
    const damage = template('damage');
    expect(addableOf(damage, ['crits', 'types', 'dot', 'health', 'armor'])).toEqual(['armor']);
    expect(addableOf({ ...damage, series: ['dot'] }, ['crits', 'types', 'dot'])).toEqual([
      'crits',
      'types',
    ]);
  });

  it('offers the templates not on screen that draw what the run has, and Custom always', () => {
    const offered = templatesFor(DEFAULT_GRAPHS, ['crits', 'types', 'dot', 'health', 'armor']);
    expect(ids(offered)).toEqual(['types', 'layers', 'armor', 'custom']);
  });
});
