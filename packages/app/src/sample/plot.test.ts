import { describe, expect, it } from 'vitest';

import { GUN_WORDS } from '@/format/attackWords';
import { felarx, fightOf, resupplyFight } from '@/testing/fight';
import { library } from '@/testing/library';
import { scenarioOf } from '@/testing/scenario';

import { barsOf, binOf, totalsOf } from './bars';
import { eventsOf } from './events';
import { linesOf } from './lines';
import { buffLanesOf } from './lanes';
import { lineWords, sideOf } from './table';
import { runSummaryOf } from './words';

const { fight } = felarx;

const sumOf = (isHatched: boolean) =>
  barsOf(fight, { series: ['crits', 'dot'], library, words: GUN_WORDS })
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
    const types = barsOf(fight, { series: ['types'], library, words: GUN_WORDS })
      .flatMap(({ segments }) => segments)
      .reduce((sum, { value }) => sum + value, 0);
    expect(types).toBeCloseTo(fight.direct, 3);
  });

  it('draws the Incarnon form from the end of the swap to it, each swap a stretch of its own (ABA-401)', () => {
    const swaps = fight.timeline.events.filter((event) => event.kind === 'swap');
    const events = eventsOf(fight);
    expect(swaps.length).toBeGreaterThan(0);
    expect(events.find(({ kind }) => kind === 'incarnon')).toEqual({
      kind: 'incarnon',
      t: swaps[0]?.until,
      until: swaps[1]?.t ?? fight.lasted,
    });
    // The gun can't fire while it swaps, so the swap isn't the form's (ABA-339 drew it as a moment).
    expect(events.filter(({ kind }) => kind === 'swap')).toEqual(
      swaps.map(({ t, until }) => ({ kind: 'swap', t, until })),
    );
  });

  it('draws health from full down, and the gauge from the hits', () => {
    const [health, gauge] = linesOf(fight, ['health', 'gauge']);
    expect(health?.points[0]?.value).toBe(health?.most);
    expect(gauge?.isDashed).toBe(true);
    expect(gauge?.most).toBeGreaterThan(0);
  });

  it('draws the gauge as a share of full: to 100% at the swap, then down to 0% in the form (ABA-478)', () => {
    // Laetum's headshots fill it in 12 shots; one run named, so every hit is traced.
    const laetum = fightOf({
      ...scenarioOf({ weaponId: 'laetum', incarnonForm: true }),
      aim: { head: 1, body: 0, missBy: 0 },
      duration: 45,
      mode: 'montecarlo',
      runs: 1,
      run: 0,
    });
    const [gauge] = linesOf(laetum.fight, ['gauge']);
    const values = gauge?.points.map(({ value }) => value) ?? [];
    const full = values.indexOf(1);
    const empty = values.indexOf(0, full);
    expect(full).toBeGreaterThan(0);
    expect(empty).toBeGreaterThan(full);
    const rising = values.slice(0, full + 1);
    expect(rising).toEqual(rising.toSorted((one, other) => one - other));
    const falling = values.slice(full, empty + 1);
    expect(falling).toEqual(falling.toSorted((one, other) => other - one));
    expect(falling).toHaveLength(217);
    expect(values[empty + 1]).toBeCloseTo(18 / 216, 9);
    expect(gauge?.most).toBe(1);
    expect(gauge && [sideOf([gauge]), lineWords(gauge, 1, GUN_WORDS)]).toEqual([
      ['100%', '50%', '0'],
      '100%',
    ]);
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
    const bars = barsOf(fight, { series: ['crits', 'dot'], library, words: GUN_WORDS, window });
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
