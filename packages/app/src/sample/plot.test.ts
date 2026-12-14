import { describe, expect, it } from 'vitest';

import { felarx, fightOf, resupplyFight } from '@/testing/fight';
import { library } from '@/testing/library';

import { barsOf, binOf, totalsOf } from './bars';
import { eventsOf } from './events';
import { linesOf } from './lines';
import { buffLanesOf } from './lanes';
import { runSummaryOf } from './words';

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

  it('draws the Incarnon form from each swap to it until the swap back, and marks each swap', () => {
    const swaps = fight.timeline.events.filter((event) => event.kind === 'swap');
    const incarnon = eventsOf(fight).filter(({ kind }) => kind === 'incarnon');
    expect(swaps.length).toBeGreaterThan(0);
    expect(incarnon.find(({ until }) => until !== undefined)).toEqual({
      kind: 'incarnon',
      t: swaps[0]?.t,
      until: swaps[1]?.t ?? fight.lasted,
    });
    // A band as long as the run reads as the plot's ground: each swap is a line of its own (ABA-339).
    expect(incarnon.filter(({ until }) => until === undefined)).toEqual(
      swaps.map(({ t }) => ({ kind: 'incarnon', t })),
    );
  });

  it('draws health from full down, and the gauge from the hits', () => {
    const [health, gauge] = linesOf(fight, ['health', 'gauge']);
    expect(health?.points[0]?.value).toBe(health?.most);
    expect(gauge?.isDashed).toBe(true);
    expect(gauge?.most).toBeGreaterThan(0);
  });

  it('has a lane for each Galvanized mod’s stacks, as a share of its most', () => {
    const rows = buffLanesOf(fight);
    expect(rows.map(({ label }) => label)).toEqual(
      expect.arrayContaining(['Galvanized Hell', 'Galvanized Savvy']),
    );
    const shares = rows.flatMap(({ spans }) => spans).map(({ share }) => share);
    expect(Math.max(...shares)).toBeLessThanOrEqual(1);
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

  it('marks each cast, named by the module cast in place of a reload, and no reload (ABA-390)', () => {
    const { fight: casting } = fightOf(resupplyFight);
    const events = eventsOf(casting);
    expect(events.filter(({ kind }) => kind === 'cast').map(({ label }) => label)).toEqual([
      'Resupply cast',
      undefined,
    ]);
    expect(events.some(({ kind }) => kind === 'reload')).toBe(false);
    // Its cast reloads the magazine all the same.
    expect(runSummaryOf(casting)).toMatch(/ · 1 reload$/);
  });
});
