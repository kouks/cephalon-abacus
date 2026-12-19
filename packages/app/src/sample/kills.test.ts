import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { felarx } from '@/testing/fight';
import { groupExpected, groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';

import { eventsOf } from './events';
import { foesOf } from './foes';
import { killsOf, targetLaneOf } from './kills';

const kills = must(killsOf(groupMedianRun, library), 'It fought a group');
const group = must(groupMedianRun.timeline.group, 'It fought a group');
const foes = foesOf(group, library);

it('has each of a group’s dead once, in the order they died, those of one shot together', () => {
  const dead = group.enemies.flatMap(({ diedAt }) => (diedAt === undefined ? [] : [diedAt]));
  expect(kills.reduce((sum, { count }) => sum + count, 0)).toBe(dead.length);
  expect(kills.map(({ t }) => t)).toEqual([...new Set(dead)].sort((one, other) => one - other));
});

it('says who died, what of, and how long it was the target', () => {
  const alone = must(
    kills.find(({ count, t }) => count === 1 && t > 0),
    'One died alone',
  );
  const index = group.enemies.findIndex(({ diedAt }) => diedAt === alone.t);
  const held = alone.t - (group.enemies[index]?.targetedAt ?? 0);
  expect(alone.tip.title).toBe(`Killed at ${alone.t.toFixed(2)} s`);
  expect(alone.tip.heading).toBe(foes[index]?.name);
  expect(alone.tip.rows.map(({ label, value }) => [label, value])).toEqual([
    ['By', 'A hit'],
    ['The target', `For ${String(Number(held.toFixed(2)))} s`],
  ]);
});

it('marks several at once as the target among them, and names those that never were', () => {
  const several = must(
    kills.find(({ count }) => count === 3),
    'Three died at once',
  );
  expect(several).toMatchObject({ isHollow: false, tip: { heading: '3 kills' } });
  const details = several.tip.rows.map(({ detail }) => detail);
  expect(details).toEqual([undefined, 'never the target', 'never the target']);
});

it('counts a group’s targets and those splash killed, and has each target’s stretch', () => {
  const lane = must(targetLaneOf(groupMedianRun, library), 'It fought a group');
  const hollow = foes.filter(({ isHollow }) => isHollow).length;
  expect(lane.summary).toBe(`${String(18 - hollow)} targeted · ${String(hollow)} died of splash`);
  expect(lane.stretches).toHaveLength(18 - hollow);
  expect(lane.stretches.at(-1)?.until).toBe(groupMedianRun.lasted);
});

it('marks a group’s kills, and where its last clears it, in place of one enemy’s death', () => {
  const kindsOf = (fight: typeof groupMedianRun) =>
    new Set(eventsOf(fight).map(({ kind }) => kind));
  expect([...kindsOf(groupExpected)]).toEqual(expect.arrayContaining(['fallen', 'cleared']));
  for (const kind of ['kill', 'break', 'death', 'end', 'cleared'] as const)
    expect(kindsOf(groupMedianRun)).not.toContain(kind);
  expect(killsOf(felarx.fight, library)).toBeUndefined();
  expect(targetLaneOf(felarx.fight, library)).toBeUndefined();
});
