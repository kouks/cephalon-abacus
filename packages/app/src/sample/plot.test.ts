import { describe, expect, it } from 'vitest';

import { felarx } from '@/testing/fight';
import { library } from '@/testing/library';

import { barsOf, binOf, binsOf, totalsOf } from './bars';
import { eventsOf } from './events';
import { linesOf } from './lines';
import { rowsOf } from './rows';
import { tableOf } from './table';

const { fight } = felarx;

const sumOf = (isHatched: boolean) =>
  barsOf(fight, { series: ['crits', 'dot'], library })
    .flatMap(({ segments }) => segments)
    .filter((segment) => (segment.isHatched === true) === isHatched)
    .reduce((sum, { value }) => sum + value, 0);

describe('what the sample run’s graphs draw', () => {
  it('bins a fight into at most 120 bars, as short as can be', () => {
    expect(binOf(10)).toBe(0.1);
    expect(binOf(30)).toBe(0.5);
    expect(binOf(60)).toBe(0.5);
    expect(binOf(61)).toBe(1);
  });

  it('has bars that add up to what the run dealt, direct and DoT', () => {
    expect(sumOf(false)).toBeCloseTo(fight.direct, 3);
    expect(sumOf(true)).toBeCloseTo(fight.dot, 3);
  });

  it('splits direct damage by type as it does by crit tier', () => {
    const types = barsOf(fight, { series: ['types'], library })
      .flatMap(({ segments }) => segments)
      .reduce((sum, { value }) => sum + value, 0);
    expect(types).toBeCloseTo(fight.direct, 3);
  });

  it('draws the Incarnon form from each swap to it until the swap back', () => {
    const swaps = fight.timeline.events.filter((event) => event.kind === 'swap');
    const forms = eventsOf(fight).filter(({ kind }) => kind === 'incarnon');
    expect(swaps.length).toBeGreaterThan(0);
    expect(forms[0]).toEqual({
      kind: 'incarnon',
      t: swaps[0]?.t,
      until: swaps[1]?.t ?? fight.lasted,
    });
  });

  it('draws health from full down, and the gauge from the hits', () => {
    const [health, gauge] = linesOf(fight, ['health', 'gauge']);
    expect(health?.points[0]?.value).toBe(health?.most);
    expect(gauge?.isDashed).toBe(true);
    expect(gauge?.most).toBeGreaterThan(0);
  });

  it('has a row for each Galvanized mod’s stacks, as a share of its most', () => {
    const rows = rowsOf(fight, ['buffs'], library);
    expect(rows.map(({ label }) => label)).toEqual(
      expect.arrayContaining(['Galvanized Hell', 'Galvanized Savvy']),
    );
    const shares = rows.flatMap(({ spans }) => spans).map(({ share }) => share);
    expect(Math.max(...shares)).toBeLessThanOrEqual(1);
  });

  it('puts a graph’s numbers in a table, a row for each bar', () => {
    const bars = barsOf(fight, { series: ['crits', 'dot'], library });
    const lines = linesOf(fight, ['health']);
    const times = binsOf(fight).map(({ t }) => t);
    const table = tableOf({ times, bars, lines });
    expect(table.columns).toEqual(['Time', 'Direct', 'DoT', 'Health']);
    expect(table.rows).toHaveLength(bars.length);
    expect(table.rows[1]?.[0]).toBe(`${String(binOf(fight.lasted))} s`);
  });

  it('bins a window from the step it starts in, finer as it is shorter, and adds up its legend', () => {
    const window = { from: 2.05, until: 4 };
    const bars = barsOf(fight, { series: ['crits', 'dot'], library, window });
    expect(bars[0]?.t).toBe(2.05);
    expect(bars.at(-1)?.until).toBeCloseTo(4, 9);
    expect(bars[1]?.t).toBeCloseTo(2.1, 9);
    const total = totalsOf(bars).reduce((sum, { value }) => sum + value, 0);
    const steps = fight.series.direct
      .slice(20, 40)
      .map((value, index) => value + (fight.series.dot[20 + index] ?? 0));
    expect(total).toBeCloseTo(
      steps.reduce((sum, value) => sum + value, 0),
      3,
    );
  });
});
