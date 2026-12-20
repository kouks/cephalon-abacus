import { expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { GUN_WORDS } from '@/format/attackWords';
import { formatShort } from '@/format/numbers';
import { groupExpected, groupMedianRun as fight } from '@/testing/groupRuns';
import { library } from '@/testing/library';

import { logKindsOf, logOf } from './eventLog';
import { blowWords, leftAt } from './eventTargets';
import { stretchesOf } from './foes';

const context = { fight, library, words: GUN_WORDS };
const group = must(fight.timeline.group, 'It fought a group');
const { rows } = logOf(context);
const labelled = (label: string) => rows.filter((row) => row.label === label);

it('has a row for each new target and each kill, naming its enemy (ABA-599)', () => {
  const dead = group.enemies.filter(({ diedAt }) => diedAt !== undefined);
  const targets = stretchesOf(group, fight.lasted).length;
  expect(labelled('New target')).toHaveLength(targets);
  expect(labelled('New target').some(({ what }) => what.includes('· 0% of'))).toBe(false);
  expect(labelled('Kill')).toHaveLength(dead.length);
  expect(rows[0]?.label).toBe('New target');
  expect(rows[0]?.foe?.name).toBe('Heavy Gunner Eximus 1');
  expect(rows[0]?.what).toMatch(/^[\d.]+ m away · 100% of its health left$/);
  expect(logKindsOf(context, rows)[0]).toEqual({
    id: 'targets',
    label: 'Targets and kills',
    count: targets + dead.length,
  });
});

it('says what killed an enemy, whether it was the target, and what it took', () => {
  for (const { foe, what, damage } of labelled('Kill')) {
    const { taken } = must(group.enemies[foe?.index ?? -1], 'It names its enemy');
    expect(what).toMatch(
      foe?.isHollow === true ? / · never the target$/ : / · the target for [\d.]+ s$/,
    );
    expect(damage).toBe(formatShort(taken.asTarget + taken.splash));
  }
  const [enemy] = group.enemies;
  const of = must(enemy, 'It has an enemy');
  expect(blowWords({ ...of, killedBy: { kind: 'hit' } }, library)).toBe('a hit');
  const byTick = (status: string) =>
    blowWords({ ...of, killedBy: { kind: 'tick', status } }, library);
  expect([byTick('bleed'), byTick('ignite')]).toEqual(['a Bleed tick', 'an Ignite tick']);
});

it('lists a kill after the shot that made it, and before the buff it earns', () => {
  const [kill, ...rest] = rows.slice(rows.findIndex(({ label }) => label === 'Kill'));
  expect(rows[rows.findIndex(({ id }) => id === kill?.id) - 1]?.kind).toMatch(/shots|targets/);
  expect(rest.find(({ t }) => t === kill?.t)?.label).toMatch(/Galvanized .* earned|Kill/);
});

it('keeps the kill that ends the run, and the kills of a window to it', () => {
  const last = must(groupExpected.timeToKill, 'The expected fight clears it');
  const expected = logOf({ ...context, fight: groupExpected }).rows;
  expect(expected.filter(({ label }) => label === 'Kill').at(-1)?.t).toBe(last);
  const inWindow = logOf(context, { from: 5, until: 8 }).rows;
  expect(inWindow.every(({ t }) => t >= 5 && t < 8)).toBe(true);
});

it('adds an enemy’s layers up for the health it has left', () => {
  const steps = (...values: readonly [number, number]) => [
    { t: 0, value: values[0] },
    { t: 2, value: values[1] },
  ];
  const layers = { overguard: steps(50, 0), shield: steps(50, 25), health: steps(100, 75) };
  expect([leftAt({ layers }, 1), leftAt({ layers }, 2)]).toEqual([1, 0.5]);
});

it('fires each shot at the target, and has each stack end on its own enemy', () => {
  const shots = rows.filter(({ kind }) => kind === 'shots');
  expect(shots[0]?.foe?.name).toBe('Heavy Gunner Eximus 1');
  expect(shots.every(({ foe }) => foe?.isHollow === false)).toBe(true);
  const endings = rows.filter(({ kind }) => kind === 'statuses');
  // Stacks an enemy dies with don't end: it has no row for them.
  const ended = group.enemies.flatMap(({ stacks, diedAt = fight.lasted }, index) =>
    stacks
      .filter(({ until }) => until < diedAt - 1e-9)
      .map(({ status, until }) => `${String(index)} ${status} ${until.toFixed(6)}`),
  );
  expect(ended.length).toBeGreaterThan(0);
  expect(endings).toHaveLength(new Set(ended).size);
  expect(endings.every(({ foe }) => foe !== undefined)).toBe(true);
  expect(endings.some(({ what }) => what.startsWith('Set on the enemy'))).toBe(false);
});

it('gives a new target no distance where a melee player moves to each (ABA-620)', () => {
  const moving = { ...group, beside: 1 };
  const melee = { ...fight, timeline: { ...fight.timeline, group: moving } };
  const [first] = logOf({ ...context, fight: melee }).rows;
  expect(first?.label).toBe('New target');
  expect(first?.what).toBe('100% of its health left');
});
