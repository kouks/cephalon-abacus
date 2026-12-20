import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { felarx } from '@/testing/fight';
import { groupExpected, groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';

import { sum } from './dealtIn';
import { enemiesOf } from './enemies';

describe.each([
  ['a drawn run', groupMedianRun],
  ['expected value', groupExpected],
])('a group’s enemies as %s left them (ABA-601)', (_, fight) => {
  const group = must(fight.timeline.group, 'It fought a group');
  const { rows, run, kinds, layout } = must(enemiesOf(fight, library), 'It fought a group');
  const textsOf = (column: string) => rows.map(({ cells }) => cells[column]?.text);
  const sumOf = (column: string) => sum(rows.map(({ cells }) => Number(cells[column]?.sortBy)));

  it('has every enemy once, the dead in order and the rest after them', () => {
    const times = rows.map(({ cells }) => Number(cells['diedAt']?.sortBy));
    expect(times).toEqual(times.toSorted((one, other) => (one === other ? 0 : one - other)));
    expect(new Set(rows.map(({ id }) => id)).size).toBe(group.enemies.length);
    const dead = group.enemies.filter(({ diedAt }) => diedAt !== undefined).length;
    const numbers = Array.from({ length: dead }, (_each, index) => String(index + 1));
    expect(textsOf('order').slice(0, dead)).toEqual(numbers);
    expect(new Set(textsOf('order').slice(dead))).toEqual(new Set(dead === 18 ? [] : ['—']));
  });

  it('gives the map each enemy’s number, as its row has it', () => {
    rows.forEach(({ id, cells }) => {
      expect(String(run.enemies[Number(id)]?.order ?? '—')).toBe(cells['order']?.text);
      expect(run.enemies[Number(id)]?.isHollow).toBe(cells['enemy']?.foe?.isHollow);
    });
    expect(layout.enemies[layout.first]?.role).toBe(group.enemies[layout.first]?.role);
  });

  it('never times one the shots weren’t fired at, though a shot made it the target as it died', () => {
    // With no retarget time the engine has a time to kill of 0 for it.
    const enemies = group.enemies.map((enemy) => ({ timeToKill: 0, ...enemy }));
    const timed = { ...fight, timeline: { ...fight.timeline, group: { ...group, enemies } } };
    const all = enemiesOf(timed, library)?.rows ?? [];
    const never = all.filter(({ cells }) => cells['enemy']?.foe?.isHollow);
    expect(never.length).toBeGreaterThan(0);
    for (const { cells } of never)
      expect([cells['targetedAt']?.text, cells['timeToKill']?.text]).toEqual(['—', '—']);
  });

  it('draws the parts a bar has alone', () => {
    const bars = rows.flatMap(({ cells }) => [cells['bar']?.bar ?? []]);
    const alone = bars.filter((bar) => bar.length === 1).map(([part]) => part?.id);
    expect(new Set(alone)).toEqual(new Set(['asTarget', 'splash']));
  });

  it('lists the kinds by role, the Eximus first', () => {
    const names = ['Heavy Gunner Eximus', 'Bombard', 'Lancer'];
    expect(kinds.rows.map(({ label }) => label)).toEqual(names);
  });

  it('adds up to what the group lost, by enemy and by kind', () => {
    expect(sumOf('asTarget') + sumOf('splash')).toBeCloseTo(fight.direct + fight.dot, 3);
    const taken = kinds.total?.slice(-2).map((text) => Number(text.replaceAll(',', '')));
    expect(taken?.[0]).toBe(Math.round(sumOf('asTarget')));
    expect(taken?.[1]).toBe(Math.round(sumOf('splash')));
  });

  it('says each dead enemy took its kind’s health', () => {
    const healths = new Map(
      kinds.rows.map(({ id, values }) => [id, Number(values[3]?.replaceAll(',', ''))]),
    );
    for (const { id, diedAt, taken } of group.enemies)
      if (diedAt !== undefined)
        expect(Math.round(taken.asTarget + taken.splash)).toBe(healths.get(id));
  });
});

it('has a dash for what an enemy never was, and says what killed it', () => {
  const { rows, kinds, words } = must(enemiesOf(groupMedianRun, library), 'It fought a group');
  const told = (index: number) =>
    Object.values(rows.at(index)?.cells ?? {}).map(({ text }) => text);
  // Never the target, so neither targeted nor timed.
  expect(told(4)).toEqual([
    ...['5', 'Bombard 4', '28 m', '—', '5.53 s'],
    ...['—', '', '—', '1,907', 'Hit'],
  ]);
  // It lived.
  expect(told(-1)).toEqual([
    ...['—', 'Lancer 11', '27.7 m', '9.53 s', '—'],
    ...['—', '', '—', '211', '—'],
  ]);
  expect(kinds.rows[2]?.values.slice(0, 2)).toEqual(['10 of 11', '5']);
  expect(words).toBe('9 targeted · 9 died of splash');
});

it('is of a group alone', () => {
  expect(enemiesOf(felarx.fight, library)).toBeUndefined();
});

it('has no Distance column where a melee player moves to each target, and tells the map (ABA-620)', () => {
  const group = must(groupMedianRun.timeline.group, 'It fought a group');
  const melee = {
    ...groupMedianRun,
    timeline: { ...groupMedianRun.timeline, group: { ...group, beside: 1 } },
  };
  const gun = must(enemiesOf(groupMedianRun, library), 'It fought a group');
  const moving = must(enemiesOf(melee, library), 'It fought a group');
  expect(gun.columns.map(({ id }) => id)).toContain('distance');
  expect(moving.columns.map(({ id }) => id)).not.toContain('distance');
  expect(moving.layout.beside).toBe(1);
  expect(gun.layout.beside).toBeUndefined();
});
