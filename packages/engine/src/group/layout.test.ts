import { FORMATIONS, MOST_IN_GROUP } from '@abacus/data/schema/group';
import { describe, expect, it } from 'vitest';

import { seededDraws, seedsFrom } from '@/resolve/seeded';

import { BODY } from './formations';
import type { Laying, Member } from './layout';
import { layoutOf } from './layout';

const group = (formation: (typeof FORMATIONS)[number], count: number) => ({
  formation,
  count,
  roster: [
    { id: 'heavy-gunner', count: 1 },
    { id: 'lancer', share: 1 },
  ],
  targeting: { rule: 'value' as const },
});

const nominal: Laying = { distance: 10 };
const run = (seed: number): Laying => ({ distance: 10, draw: seededDraws(seed) });

const closest = (members: readonly Member[]) =>
  Math.min(
    ...members.flatMap((one, index) =>
      members.slice(index + 1).map((other) => Math.hypot(one.x - other.x, one.y - other.y)),
    ),
  );

describe.each(FORMATIONS)('the %s preset', (formation) => {
  it('stands its nearest at the distance, with as many as the group holds', () => {
    const members = layoutOf(group(formation, 12), nominal);
    expect(members).toHaveLength(12);
    expect(Math.min(...members.map(({ y }) => y))).toBeCloseTo(10);
  });

  it('lays out the same group for the same seed', () => {
    expect(layoutOf(group(formation, 12), run(5))).toEqual(layoutOf(group(formation, 12), run(5)));
    expect(layoutOf(group(formation, 12), run(5))).not.toEqual(
      layoutOf(group(formation, 12), run(6)),
    );
  });

  it('never stands two enemies closer than a body', () => {
    const counts = [2, 3, 5, 7, 10, 16, 25, MOST_IN_GROUP];
    const seeds = seedsFrom(1, 50);
    const nearestOf = (count: number) =>
      seeds.map((seed) => closest(layoutOf(group(formation, count), run(seed))));
    const nearest = counts.flatMap(nearestOf);
    expect(Math.min(...nearest)).toBeGreaterThanOrEqual(BODY);
  });

  it('centres the drawn layouts on the nominal one', () => {
    const runs = seedsFrom(2, 2000).map((seed) => layoutOf(group(formation, 9), run(seed)));
    const mean = (index: number, axis: 'x' | 'y') =>
      runs.reduce((sum, members) => sum + (members[index]?.[axis] ?? 0), 0) / runs.length;
    layoutOf(group(formation, 9), nominal).forEach(({ x, y }, index) => {
      expect(mean(index, 'x')).toBeCloseTo(x, 1);
      expect(mean(index, 'y')).toBeCloseTo(y, 1);
    });
  });
});

describe('a group laid out', () => {
  it('keeps the roster counts in every run', () => {
    const counted = (members: readonly Member[]) =>
      members.filter(({ id }) => id === 'heavy-gunner').length;
    expect(counted(layoutOf(group('spread', 7), nominal))).toBe(1);
    expect(counted(layoutOf(group('spread', 7), run(9)))).toBe(1);
  });

  it('places a case at its own places, seed or none', () => {
    const placed = [
      { id: 'lancer', x: 0, y: 12 },
      { id: 'heavy-gunner', x: 1, y: 15 },
    ];
    const at = { placed, targeting: { rule: 'value' as const } };
    expect(layoutOf(at, run(1))).toEqual(placed);
  });

  it('puts a lone enemy at the distance', () => {
    expect(layoutOf(group('huddle', 1), nominal)).toMatchObject([{ id: 'heavy-gunner', y: 10 }]);
  });
});
