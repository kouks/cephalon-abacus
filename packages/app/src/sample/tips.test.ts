import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { GUN_WORDS, attackWordsOf } from '@/format/attackWords';
import { felarx, gram } from '@/testing/fight';
import { library, weaponOf } from '@/testing/library';
import { felarxExpected } from '@/testing/runs';

import { barsOf } from './bars';
import type { SeriesId } from './layout';
import { shotsOf } from './shots';

const { fight } = felarx;

const firstTip = (result = fight) => {
  const bars = barsOf(result, { series: ['crits', 'dot'], library, words: GUN_WORDS });
  const bar = bars.find(({ tip }) => tip?.heading !== undefined);
  return { bar, tip: bar?.tip };
};

describe('what a bar’s tooltip says', () => {
  it('numbers the shots, each the weapon’s own hits at one moment', () => {
    const shots = shotsOf(fight.trace);
    const hits = shots.flatMap((shot) => shot.hits);
    expect(shots[0]?.number).toBe(1);
    expect(hits.every(({ extraOf }) => extraOf === undefined)).toBe(true);
    expect(hits).toHaveLength(fight.trace.filter(({ extraOf }) => extraOf === undefined).length);
  });

  it('names the shot, its pellets of each crit tier, and what they inflicted', () => {
    const { bar, tip } = firstTip();
    const isInBar = ({ t }: { t: number }) => bar !== undefined && t >= bar.t && t < bar.until;
    const shot = must(shotsOf(fight.trace).find(isInBar), 'No shot in the bar');
    expect(tip?.heading).toBe(`Shot ${String(shot.number)} · ${String(shot.hits.length)} pellets`);
    const tiers = tip?.rows.filter(({ key }) => key.startsWith('tier-')) ?? [];
    expect(tiers.length).toBeGreaterThan(0);
    for (const { key, detail } of tiers) {
      const count = shot.hits.filter(({ critTier }) => `tier-${String(critTier)}` === key).length;
      expect(detail).toBe(`${String(count)} pellet${count === 1 ? '' : 's'}`);
    }
  });

  it('counts the shot that ends the fight in the last bar, as a click on it does (ABA-308)', () => {
    const last = must(shotsOf(fight.trace).at(-1), 'It fires');
    expect(last.t).toBe(fight.lasted);
    const bars = barsOf(fight, { series: ['crits'], library, words: GUN_WORDS });
    expect(bars.at(-1)?.tip?.heading).toMatch(`Shot ${String(last.number)} · `);
  });

  it('says what a bar’s shots inflicted, every proc of them', () => {
    const bars = barsOf(fight, { series: ['crits'], library, words: GUN_WORDS });
    const bar = must(
      bars.find(({ tip }) => tip?.notes.length === 1),
      'No bar inflicts',
    );
    const isInBar = ({ t }: { t: number }) => t >= bar.t && t < bar.until;
    const hits = shotsOf(fight.trace)
      .filter(isInBar)
      .flatMap((shot) => shot.hits);
    const procs = hits.flatMap(({ procs: each }) => each);
    const [note] = bar.tip?.notes ?? [];
    const counts = (note?.value ?? '').split(', ').map((each) => Number(each.split(' ')[0]));
    expect(note?.label).toBe('Inflicts');
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(
      procs.reduce((sum, { count }) => sum + count, 0),
    );
  });

  it('counts no pellets by tier in expected value, where each hit is a mix of them', () => {
    const tiers = firstTip(felarxExpected).tip?.rows.filter(({ key }) => key.startsWith('tier-'));
    expect(tiers?.length).toBeGreaterThan(0);
    expect(tiers?.every(({ detail }) => detail === undefined)).toBe(true);
  });
});

describe('the graph’s lines in a bar’s tooltip (ABA-423)', () => {
  const words = attackWordsOf(weaponOf('gram'));
  const tippedBars = (series: readonly SeriesId[]) =>
    barsOf(gram.fight, { series, library, words }).filter(({ tip }) => tip !== undefined);

  it('gives the combo counter as each bar starts', () => {
    const [first, , third] = tippedBars(['crits', 'combo']);
    expect(first?.tip?.notes.at(-1)).toEqual({
      key: 'combo',
      label: 'Combo counter',
      value: '1 hit · 1x',
    });
    expect(third?.t).toBeCloseTo(2.5);
    expect(third?.tip?.notes.at(-1)?.value).toBe('3 hits · 1x');
  });

  it('lists only the lines the graph turns on', () => {
    const [first] = tippedBars(['crits']);
    expect(first?.tip?.notes.map(({ key }) => key)).toEqual(['inflicts']);
  });
});
