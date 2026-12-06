import { describe, expect, it } from 'vitest';

import { settle, steadyCounts, swingsByMultiplier, swingsTo } from './rotationCount';

describe('the swings a rotation climbs by (BIBLE §12)', () => {
  it('takes as many whole swings as get the count there', () => {
    expect(swingsTo({ from: 0, to: 40, points: [1] })).toBe(40);
    expect(swingsTo({ from: 20.5, to: 40, points: [1] })).toBe(20);
    expect(swingsTo({ from: 0, to: 40, points: [1.3] })).toBe(31);
    expect(swingsTo({ from: 45, to: 40, points: [1] })).toBe(0);
  });

  it('counts a swing that gets there exactly as one, through rounding', () => {
    expect(swingsTo({ from: 36.1, to: 40, points: [1.3] })).toBe(3);
  });

  it('puts each swing at the count before its own points', () => {
    expect(swingsByMultiplier({ from: 0, to: 40, points: [1] }, 12)).toEqual([
      { swing: 0, multiplier: 1, count: 20 },
      { swing: 0, multiplier: 2, count: 20 },
    ]);
    expect(swingsByMultiplier({ from: 19.5, to: 40, points: [1] }, 12)).toEqual([
      { swing: 0, multiplier: 1, count: 1 },
      { swing: 0, multiplier: 2, count: 20 },
    ]);
  });

  it('keeps swings past the most multiplier at it', () => {
    const swings = swingsByMultiplier({ from: 210, to: 240, points: [2] }, 12);
    expect(swings).toEqual([
      { swing: 0, multiplier: 11, count: 5 },
      { swing: 0, multiplier: 12, count: 10 },
    ]);
  });

  it('has none when the count is there already', () => {
    expect(swingsByMultiplier({ from: 30, to: 20, points: [1] }, 12)).toEqual([]);
  });
});

describe('a rotation once steady (BIBLE §12)', () => {
  const climb = { from: 0, to: 40, points: [1] };

  it('starts each cycle from none without Heavy Attack Efficiency', () => {
    expect(settle(() => 0, climb)).toEqual([{ from: 0, start: 0, reached: 40 }]);
  });

  it('starts from the share kept of the count the swings got to', () => {
    expect(settle((count) => count / 2, climb)).toEqual([{ from: 20, start: 0, reached: 40 }]);
  });

  it('settles where the share kept of a glaive’s throw as well keeps it: 50% of 41 + 1', () => {
    const [cycle, ...more] = settle((count) => (count + 1) / 2, climb);
    expect(more).toEqual([]);
    expect(cycle?.from).toBeCloseTo(21, 8);
    expect(cycle?.reached).toBeCloseTo(41, 8);
  });

  it('starts from the initial combo where it is more', () => {
    expect(settle(() => 30, { ...climb, to: 20 })).toEqual([{ from: 30, start: 0, reached: 30 }]);
  });

  it('goes round two counts at 1.5 points a swing: 20 to 41, and 20.5 to 40', () => {
    const cycles = settle((count) => count / 2, { ...climb, points: [1.5] });
    const rounded = cycles.map(({ from, reached }) => [+from.toFixed(6), +reached.toFixed(6)]);
    expect(rounded.sort()).toEqual([
      [20, 41],
      [20.5, 40],
    ]);
  });
});

describe('a steady rotation’s swings and heavy attacks a cycle (BIBLE §12)', () => {
  it('averages the cycles it goes round: 14 and 13 swings are 13.5', () => {
    const climb = { from: 0, to: 40, points: [1.5] };
    const { swings, heavies } = steadyCounts((count) => count / 2, climb, 12);
    expect(swings.map(({ multiplier, count }) => [multiplier, +count.toFixed(9)])).toEqual([
      [2, 13.5],
    ]);
    expect(heavies).toEqual([{ swing: 0, multiplier: 3, count: 1 }]);
  });
});

describe('a stance combo’s climb (BIBLE §12)', () => {
  it('adds each swing’s points in order, round and round, from the one it starts at', () => {
    expect(swingsTo({ from: 0, to: 20, points: [3, 5] })).toBe(6);
    expect(swingsTo({ from: 0, to: 20, points: [3, 5], start: 1 })).toBe(5);
    expect(swingsByMultiplier({ from: 0, to: 20, points: [3, 5], start: 1 }, 12)).toEqual([
      { swing: 0, multiplier: 1, count: 2 },
      { swing: 1, multiplier: 1, count: 3 },
    ]);
  });
});
