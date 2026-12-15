import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { MELEE_WORDS } from '@/format/attackWords';
import { gram, tennokai } from '@/testing/fight';
import { library } from '@/testing/library';

import { availableOf } from './available';
import { graphViewOf } from './graphView';
import { TEMPLATES } from './layout';
import { linesOf } from './lines';
import { readingAt } from './reading';
import { countOf, lanesOf, shownLanes } from './timelineLanes';

const { fight } = tennokai;
const combo = must(
  TEMPLATES.find(({ id }) => id === 'combo'),
  'No Combo template',
);

describe('Tennokai opportunities on the Combo graph (ABA-430)', () => {
  it('draws each one up as the run’s timeline has it: Discipline’s Merit’s, on the 4th swing', () => {
    const [line] = linesOf(fight, ['tennokai']);
    expect(line?.label).toBe('Tennokai opportunity');
    expect(line?.points).toEqual(fight.timeline.tennokai);
    expect(line?.points).toEqual([
      { t: 0, value: 0 },
      { t: 3.75, value: 1 },
      { t: 5.75, value: 0 },
    ]);
  });

  it('is beside the combo counter, saying whether one is up at the window’s end', () => {
    expect(combo.series).toEqual(['combo', 'tennokai']);
    const graph = graphViewOf(combo, {
      fight,
      library,
      words: MELEE_WORDS,
      marks: [],
      window: undefined,
      selected: undefined,
      onSelect: () => undefined,
    });
    expect(graph.legend).toContainEqual(
      expect.objectContaining({ label: 'Tennokai opportunity', value: 'None' }),
    );
  });

  it('has nothing to draw without Tennokai', () => {
    expect(availableOf(fight)).toContain('tennokai');
    expect(availableOf(gram.fight)).not.toContain('tennokai');
  });
});

describe('Tennokai’s lane on the timeline (ABA-430)', () => {
  const lanes = lanesOf(fight, library, { weapon: 'Gram Prime', words: MELEE_WORDS });

  it('sits with the weapon, under the combo counter, counted as one of its rows', () => {
    expect(lanes.tennokai?.label).toBe('Tennokai opportunity');
    expect(countOf(lanes, 'weapon')).toBe(3);
    expect(shownLanes(lanes, ['weapon']).tennokai).toBe(lanes.tennokai);
    expect(shownLanes(lanes, ['buffs']).tennokai).toBeUndefined();
    const none = lanesOf(gram.fight, library, { weapon: 'Gram Prime', words: MELEE_WORDS });
    expect(none.tennokai).toBeUndefined();
  });

  it('reads whether one is up at the cursor, and how long it has left', () => {
    const at = (t: number) =>
      readingAt(shownLanes(lanes, ['weapon']), t)
        .sections.flatMap(({ rows }) => rows)
        .find(({ key }) => key === 'tennokai')?.value;
    expect(at(3)).toBe('None');
    expect(at(4.75)).toBe('Up, 1 s left');
    expect(at(6)).toBe('None');
  });
});
