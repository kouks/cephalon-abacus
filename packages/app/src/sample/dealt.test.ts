import { describe, expect, it } from 'vitest';

import { GUN_WORDS } from '@/format/attackWords';
import { groupExpected, groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';
import { felarxExpected, felarxMedianRun } from '@/testing/runs';

import { dealtTableOf } from './dealt';
import { dealtIn, sum } from './dealtIn';
import { SPLITS } from './dealtLines';
import { tickLines } from './dealtTicks';

const FIGHTS = { drawn: felarxMedianRun, expected: felarxExpected };
const SPLIT_IDS = ['source', 'tier', 'type'] as const;
const amounts = (lines: readonly { amount: number }[]) => sum(lines.map(({ amount }) => amount));

describe('what the run dealt', () => {
  for (const [mode, fight] of Object.entries(FIGHTS)) {
    for (const split of SPLIT_IDS) {
      it(`adds up to what the ${mode} run dealt, split by ${split}`, () => {
        const lines = SPLITS[split](dealtIn(fight, library));
        expect(amounts(lines)).toBeCloseTo(fight.direct + fight.dot, 3);
      });
    }
  }

  it('adds up to what a group’s layers lost, however it is split (ABA-600)', () => {
    for (const fight of [groupMedianRun, groupExpected]) {
      for (const split of Object.values(SPLITS)) {
        expect(amounts(split(dealtIn(fight, library)))).toBeCloseTo(fight.direct + fight.dot, 3);
      }
    }
  });

  it('leaves the overkill of a tick that kills out of its row (ABA-600)', () => {
    const dealt = dealtIn(felarxMedianRun, library);
    const half = { ...dealt, ticks: dealt.ticks.map((tick) => ({ ...tick, kept: 0.5 })) };
    expect(amounts(tickLines(dealt))).toBeGreaterThan(0);
    expect(amounts(tickLines(half))).toBeCloseTo(amounts(tickLines(dealt)) / 2, 6);
  });

  it('says how much of a group’s damage the target took and the others, and how many (ABA-600)', () => {
    const table = dealtTableOf(groupMedianRun, library, { split: 'reached', words: GUN_WORDS });
    expect(table).toMatchObject({ first: 'Reached', columns: ['enemies', 'dps'] });
    const { enemies = [] } = groupMedianRun.timeline.group ?? {};
    expect(table.rows.map(({ label, cells }) => [label, cells.enemies])).toEqual([
      ['The target', String(enemies.filter(({ taken }) => taken.asTarget > 0).length)],
      ['Splash', String(enemies.filter(({ taken }) => taken.splash > 0).length)],
    ]);
    expect(table.rows[1]?.children?.map(({ label }) => label)).toEqual(['Direct hits', 'DoT']);
  });

  it('lists a group’s enemies by role, then by name and number (ABA-600)', () => {
    const lines = SPLITS.enemy(dealtIn(groupMedianRun, library));
    expect(lines.map(({ foe }) => foe?.role)).toEqual([
      ...['eximus', 'eximus'],
      ...Array.from({ length: 5 }, () => 'heavy'),
      ...Array.from({ length: 11 }, () => 'fodder'),
    ]);
    expect(lines.slice(-2).map(({ label }) => label)).toEqual(['Lancer 10', 'Lancer 11']);
  });

  it('opens direct hits to their damage types, which add up to them', () => {
    const [direct] = SPLITS.source(dealtIn(felarxMedianRun, library));
    expect(direct?.label).toBe('Direct hits');
    expect(amounts(direct?.children ?? [])).toBeCloseTo(direct?.amount ?? 0, 6);
    expect(direct?.hits).toBe(felarxMedianRun.trace.filter((hit) => !hit.extraOf).length);
  });

  it('counts a crit tier’s hits and its share of crits where the run drew them', () => {
    const lines = SPLITS.tier(dealtIn(felarxMedianRun, library));
    const white = lines.find(({ id }) => id === 'tier-0');
    const pellets = felarxMedianRun.trace.filter((hit) => !hit.extraOf && hit.critTier === 0);
    expect(white?.hits).toBe(pellets.length);
    expect(white?.crit).toBe(0);
  });

  it('counts only the steps a window starts in, as its damage does', () => {
    const { step, types } = felarxMedianRun.timeline.dealt;
    const window = { from: 1, until: 2 };
    const inWindow = sum(
      types.flatMap(({ values }) => values.slice(Math.round(1 / step), Math.round(2 / step))),
    );
    const hits = SPLITS.type(dealtIn(felarxMedianRun, library, window)).filter(
      ({ id }) => !id.startsWith('ticks:'),
    );
    expect(amounts(hits)).toBeCloseTo(inWindow, 3);
  });

  it('sums up the window and names its first column by the split', () => {
    const table = dealtTableOf(felarxMedianRun, library, { split: 'tier', words: GUN_WORDS });
    expect(table.first).toBe('Crit tier');
    expect(table.words).toMatch(/^The whole run · \d+ shots · \d+ pellets$/);
    expect(table.total.share).toBe('100%');
    const windowed = dealtTableOf(felarxMedianRun, library, {
      split: 'source',
      window: { from: 1, until: 2 },
      words: GUN_WORDS,
    });
    expect(windowed.words).toMatch(/^In 1 to 2 s · /);
  });
});
