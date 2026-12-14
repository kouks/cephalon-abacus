import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { counterWords } from '@/engine/multipliers';
import { GUN_WORDS, MELEE_WORDS, attackWordsOf } from '@/format/attackWords';
import { felarx, gram } from '@/testing/fight';
import { library, weaponOf } from '@/testing/library';

import { availableOf } from './available';
import { graphViewOf } from './graphView';
import { TEMPLATES } from './layout';
import { linesOf } from './lines';
import { readingAt } from './reading';
import { countOf, lanesOf, shownLanes } from './timelineLanes';

const { fight } = gram;
const combo = must(
  TEMPLATES.find(({ id }) => id === 'combo'),
  'No Combo template',
);
const graphOf = () =>
  graphViewOf(combo, {
    fight,
    library,
    words: MELEE_WORDS,
    marks: [],
    window: undefined,
    selected: undefined,
    onSelect: () => undefined,
  });

it('says a counter in hits, and its multiplier to the weapon’s most', () => {
  expect(counterWords(47)).toBe('47 hits · 3x');
  expect(counterWords(1)).toBe('1 hit · 1x');
  expect(counterWords(47, 2)).toBe('47 hits · 2x');
  const gramPrime = weaponOf('gram-prime');
  const capped = { ...gramPrime, melee: { ...must(gramPrime.melee, 'No melee'), comboMost: 2 } };
  expect(attackWordsOf(capped)).toEqual({ ...MELEE_WORDS, comboMost: 2 });
});

describe('the Combo graph of a melee run', () => {
  it('draws the counter in hits, stepping as the run’s timeline has it', () => {
    const [line] = linesOf(fight, ['combo']);
    expect(line?.label).toBe('Combo counter');
    expect(line?.points).toEqual(fight.timeline.combo);
    expect(line?.points.map(({ value }) => value)).toEqual([1, 2, 3, 4]);
  });

  it('says the counter at the window’s end with its multiplier', () => {
    expect(graphOf().legend).toEqual([
      expect.objectContaining({ label: 'Combo counter', value: '4 hits · 1x' }),
    ]);
  });

  it('has nothing to draw for a gun', () => {
    expect(availableOf(fight)).toContain('combo');
    expect(availableOf(felarx.fight)).not.toContain('combo');
    expect(linesOf(felarx.fight, ['combo'])).toEqual([]);
  });
});

describe('the combo counter’s lane on the timeline', () => {
  const lanes = lanesOf(fight, library, { weapon: 'Gram Prime', words: MELEE_WORDS });

  it('sits with the weapon, counted as one of its rows', () => {
    expect(lanes.combo?.label).toBe('Combo counter');
    expect(countOf(lanes, 'weapon')).toBe(2);
    expect(shownLanes(lanes, ['weapon']).combo).toBe(lanes.combo);
    expect(shownLanes(lanes, ['buffs']).combo).toBeUndefined();
    const gun = lanesOf(felarx.fight, library, { weapon: 'Felarx', words: GUN_WORDS });
    expect(gun.combo).toBeUndefined();
    expect(countOf(gun, 'weapon')).toBe(1);
  });

  it('reads the counter and its multiplier at the cursor', () => {
    const rows = readingAt(shownLanes(lanes, ['weapon']), 3).sections.flatMap(({ rows }) => rows);
    expect(rows.map(({ key, value }) => [key, value])).toEqual([
      ['weapon', expect.stringMatching(/^magazine 1, 3 swings fired$/)],
      ['combo', '3 hits · 1x'],
    ]);
  });
});
