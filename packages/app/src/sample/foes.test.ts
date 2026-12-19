import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';

import { firedAt, foesOf, stretchesOf } from './foes';

const group = must(groupMedianRun.timeline.group, 'It fought a group');
const [first, second] = group.enemies;
const enemy = must(first, 'It has a first enemy');

it('numbers the enemies of a kind from the nearest (ABA-599)', () => {
  const foes = foesOf(group, library);
  const fired = stretchesOf(group, groupMedianRun.lasted).map(({ enemy: index }) => index);
  const lancers = foes.filter(({ name }) => name.startsWith('Lancer'));
  const nearestFirst = lancers.toSorted((one, other) => one.distance - other.distance);
  expect(nearestFirst.map(({ name }) => name)).toEqual(
    Array.from({ length: 11 }, (_, index) => `Lancer ${String(index + 1)}`),
  );
  expect(foes.map(({ isHollow }) => isHollow)).toEqual(
    group.enemies.map((_, index) => !fired.includes(index)),
  );
});

it('drops the faction’s word where room is short, and no other', () => {
  const shortOf = (id: string) =>
    foesOf({ ...group, enemies: [{ ...enemy, id }] }, library)[0]?.short;
  expect(shortOf('kuva-heavy-gunner')).toBe('Heavy Gunner 1');
  expect(shortOf('arid-lancer')).toBe('Arid Lancer 1');
  expect(shortOf('lancer')).toBe('Lancer 1');
});

const targets = {
  ...group,
  enemies: [{ ...enemy, diedAt: 2 }, must(second, 'It has a second')].map(
    ({ diedAt, ...each }, index) =>
      index === 0 && diedAt !== undefined ? { ...each, diedAt } : each,
  ),
  target: [
    { t: 0, value: 0 },
    { t: 2.5, value: 1 },
  ],
};

it('ends a target’s stretch at its death, and the last’s with the run', () => {
  expect(stretchesOf(targets, 9)).toEqual([
    { enemy: 0, range: { from: 0, until: 2 } },
    { enemy: 1, range: { from: 2.5, until: 9 } },
  ]);
});

it('counts no target that the shot before it killed, as it was never fired at', () => {
  const target = [
    { t: 0, value: 0 },
    { t: 2, value: 1 },
    { t: 2, value: 2 },
  ];
  const enemies = [2, 2, 5].map((diedAt) => ({ ...enemy, diedAt }));
  const run = { ...group, enemies, target };
  expect(stretchesOf(run, 9).map(({ enemy: index }) => index)).toEqual([0, 2]);
  expect(foesOf(run, library).map(({ isHollow }) => isHollow)).toEqual([false, true, false]);
});

it('has a shot fired at the target it kills, not the next', () => {
  expect([0, 2.5, 3].map((t) => firedAt(targets, t))).toEqual([0, 0, 1]);
});
