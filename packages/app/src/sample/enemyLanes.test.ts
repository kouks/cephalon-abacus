import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { GUN_WORDS } from '@/format/attackWords';
import { felarx } from '@/testing/fight';
import { groupExpected, groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';

import { enemyLanesOf, groupRowsAt, pinnedBy, statusesOnOf } from './enemyLanes';
import { stacksAt } from './lines';
import { countOf, DEFAULT_GROUPS, lanesOf, rowsShown, shownLanes } from './timelineLanes';

const group = must(groupMedianRun.timeline.group, 'It fought a group');
const lanes = must(enemyLanesOf(groupMedianRun, library), 'It fought a group');
const valuesAt = (t: number) => groupRowsAt(lanes, t).map(({ value }) => value);

/** The second Eximus: stacks of Bleed land on it at 0.5 s and 1.17 s, and it dies at 5.53 s. */
const eximus = group.enemies.findIndex(
  ({ targetedAt, diedAt = 0 }) => targetedAt === 0 && diedAt > 0,
);

const lanesWith = (pinned?: number) =>
  lanesOf(groupMedianRun, library, { weapon: 'Felarx', words: GUN_WORDS, pinned });

describe('a battle group on the timeline (ABA-602)', () => {
  it('has a row for each enemy, in the order they died, the rest last', () => {
    const times = lanes.rows.map(({ diedAt = Infinity }) => diedAt);
    expect(times).toHaveLength(18);
    expect(times).toEqual(times.toSorted((one, other) => (one === other ? 0 : one - other)));
    expect(lanes.rows.at(-1)).toMatchObject({ name: 'Lancer 11', lasted: 10 });
  });

  it('has the target’s stretches on its own row alone, one after another', () => {
    const stretches = lanes.rows.flatMap((row) => row.stretches).toSorted((a, b) => a.t - b.t);
    expect(stretches).toHaveLength(9);
    stretches.slice(1).forEach(({ t }, index) => {
      expect(t).toBeGreaterThanOrEqual(stretches[index]?.until ?? Infinity);
    });
    for (const { isHollow, stretches: own } of lanes.rows) expect(own.length === 0).toBe(isHollow);
  });

  it('reads the target, what it has left and how many are alive at a moment', () => {
    expect(groupRowsAt(lanes, 3).map(({ label }) => label)).toEqual([
      ...['Target', 'Its health left', 'Enemies alive'],
    ]);
    expect(valuesAt(3)).toEqual(['Heavy Gunner Eximus 2', '68.6%', '15 of 18']);
    expect(valuesAt(10)).toEqual(['Lancer 11', '75.8%', '1 of 18']);
  });

  it('shows the target’s statuses, a rule where it changes, or those of the enemy pinned', () => {
    const on = must(statusesOnOf(groupMedianRun, library, undefined), 'It fought a group');
    expect(on.value).toBe('target');
    expect(on.options[0]).toEqual({ id: 'target', label: 'The target' });
    expect(on.changes).toHaveLength(8);
    expect(pinnedBy(on.value)).toBeUndefined();
    const pinned = must(statusesOnOf(groupMedianRun, library, eximus), 'It fought a group');
    expect(pinned.changes).toEqual([]);
    expect(pinnedBy(pinned.value)).toBe(eximus);
    expect(pinned.options.find(({ id }) => id === pinned.value)?.label).toBe(
      'Heavy Gunner Eximus 2',
    );
  });

  it('ends a pinned enemy’s stacks as it dies', () => {
    const bleed = must(
      lanesWith(eximus).debuffs.find(({ key }) => key === 'bleed'),
      'It bled',
    );
    expect(stacksAt(bleed.steps, 2)).toBe(2);
    expect(stacksAt(bleed.steps, 6)).toBe(0);
    expect(bleed.detail).toBe('2 procs · average 1.9');
    expect(lanesWith().debuffs.map(({ key }) => key)).toEqual(
      groupMedianRun.timeline.statuses.map(({ status }) => status),
    );
  });

  it('counts its enemies among the rows, and one enemy has none', () => {
    const all = lanesWith();
    expect(countOf(all, 'enemies')).toBe(18);
    expect(rowsShown(all, ['weapon', 'enemies'])).toBe(19);
    expect(Object.keys(shownLanes(all, ['enemies']))).toEqual(['enemies']);
    const one = lanesOf(felarx.fight, library, { weapon: 'Felarx', words: GUN_WORDS });
    expect(countOf(one, 'enemies')).toBe(0);
    expect(shownLanes(one, DEFAULT_GROUPS)).not.toHaveProperty('enemies');
    expect(shownLanes(one, DEFAULT_GROUPS)).not.toHaveProperty('statusesOn');
  });

  it('has no armor among the layers, as the hits don’t say whose it is', () => {
    for (const fight of [groupMedianRun, groupExpected]) {
      const { layers } = lanesOf(fight, library, { weapon: 'Felarx', words: GUN_WORDS });
      expect(layers.map(({ id }) => id)).not.toContain('armor');
    }
  });
});
