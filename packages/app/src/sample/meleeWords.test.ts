import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { GUN_WORDS, MELEE_WORDS, attackWordsOf, counted } from '@/format/attackWords';
import { metricsOf } from '@/results/results';
import { gram } from '@/testing/fight';
import { library, weaponOf } from '@/testing/library';

import { barsOf } from './bars';
import { dealtTableOf } from './dealt';
import { logKindsOf, logOf } from './eventLog';
import { weaponLaneOf } from './lanes';
import { shotSummaryOf } from './shotSummary';
import { shotsOf } from './shots';

const { fight } = gram;
const words = MELEE_WORDS;

it('says swing and hit for a melee weapon, shot and pellet for a gun', () => {
  expect(attackWordsOf(weaponOf('gram-prime'))).toBe(MELEE_WORDS);
  expect(attackWordsOf(weaponOf('felarx'))).toBe(GUN_WORDS);
  expect(attackWordsOf(undefined)).toBe(GUN_WORDS);
  expect([counted(1, 'hit'), counted(2, 'swing')]).toEqual(['1 hit', '2 swings']);
});

describe('a melee build’s sample run in its words', () => {
  it('heads a bar’s tooltip by the swing and its hits', () => {
    const bars = barsOf(fight, { series: ['crits'], library, words });
    const heading = must(bars.find(({ tip }) => tip?.heading !== undefined)?.tip, 'No tip').heading;
    expect(heading).toMatch(/^Swing \d+ · \d+ hits?$/);
  });

  it('logs swings, toggled as Swings', () => {
    const context = { fight, library, words };
    const { rows } = logOf(context);
    expect(rows.find(({ kind }) => kind === 'shots')?.label).toBe('Swing 1');
    expect(logKindsOf(context, rows).find(({ id }) => id === 'shots')?.label).toBe('Swings');
  });

  it('counts swings and hits in the table, the lane and a swing’s summary', () => {
    const shots = shotsOf(fight.trace);
    expect(dealtTableOf(fight, library, { split: 'tier', words }).words).toMatch(
      /^The whole run · \d+ swings · \d+ hits?$/,
    );
    expect(weaponLaneOf(fight, 'Gram Prime', words).words).toMatch(/^\d+ swings/);
    const summary = shotSummaryOf(must(shots[0], 'No swing'), { library, words });
    expect(summary.words).toMatch(/^damage in \d+ hits?$/);
  });

  it('names its damage per swing', () => {
    const labels = metricsOf(gram.result, { fight, words }).map(({ label }) => label);
    expect(labels).toContain('Per swing');
    expect(labels).not.toContain('Per shot');
  });
});
