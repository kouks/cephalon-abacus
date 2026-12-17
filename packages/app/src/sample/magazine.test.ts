import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { GUN_WORDS } from '@/format/attackWords';
import { felarx, gram } from '@/testing/fight';

import { availableOf, missingOf } from './available';
import { SERIES } from './layout';
import { linesOf } from './lines';
import { lineWords } from './table';

describe('the magazine as a line on the graphs (ABA-549)', () => {
  const line = must(linesOf(felarx.fight, ['magazine'])[0], 'Felarx has a magazine');

  it('draws the rounds left, a round a shot, out of the full magazine', () => {
    expect(SERIES.magazine).toEqual({ label: 'Magazine', kind: 'line' });
    expect(line.label).toBe('Magazine');
    expect(line.points).toEqual(felarx.fight.timeline.magazine);
    expect(line.points.slice(0, 7).map(({ value }) => value)).toEqual([6, 5, 4, 3, 2, 1, 0]);
    expect(line.most).toBe(6);
  });

  it('holds through its Incarnon form, whose rounds are the gauge’s', () => {
    const swap = felarx.fight.timeline.events.find((event) => event.kind === 'swap');
    expect(swap).toBeDefined();
    expect(line.points.every(({ t }) => t <= (swap?.t ?? 0))).toBe(true);
    expect(Math.max(...line.points.map(({ value }) => value))).toBe(6);
  });

  it('says its rounds of the full magazine, as the counter does', () => {
    expect(lineWords(line, 3, GUN_WORDS)).toBe('3 / 6');
    expect(lineWords(line, 2.5, GUN_WORDS)).toBe('2.5 / 6');
  });

  it('is offered by a gun with a magazine alone', () => {
    expect(availableOf(felarx.fight)).toContain('magazine');
    expect(availableOf(gram.fight)).not.toContain('magazine');
    expect(missingOf('magazine')).toBe('The weapon has no magazine, or its shots cost nothing');
  });
});
