import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { fightGroupOf as fight, groupOf } from '@/testing/group';
import { attackOf, BLAST } from '@/testing/metrics';

import type { GroupEnemy } from './groupTimeline';
import type { StatusSteps } from './stackSteps';
import type { Timeline } from './timeline';

/** A rifle that bleeds each hit, and an explosion that poisons everyone around it. */
const ATTACKS = [
  attackOf('normal', { damage: { slash: 20 }, statusChance: 1, linkedAttacks: ['blast'] }),
  { ...BLAST, damage: { toxin: 4 }, statusChance: 1 },
];

/** 4 s between targets, so the first stacks on the last one end before its turn. */
const fought = (mode: string) => {
  const group = groupOf(['chief', 'grunt', 'brute'], { retarget: 4 });
  const { timeline } = fight({ attacks: ATTACKS, scenario: { mode, group, duration: 20 } });
  return { timeline, enemies: must(timeline.group, 'A group fight has its group').enemies };
};

/** Each status's stacks at a time, those at none left out. */
const stacksAt = (statuses: readonly StatusSteps[], at: number) =>
  Object.fromEntries(
    statuses.flatMap(({ status, steps }) => {
      const value = steps.findLast(({ t }) => t <= at)?.value ?? 0;
      return value > 0 ? [[status, value]] : [];
    }),
  );

/** Moments over the time an enemy was the target. */
const momentsOf = ({ targetedAt = 0, diedAt = 0 }: GroupEnemy) =>
  Array.from({ length: 50 }, (_, index) => targetedAt + ((diedAt - targetedAt) * index) / 50);

/** The stacks live at a time, each from no sooner than another. */
const liveAt = (stacks: Timeline['stacks'], at: number, from = 0) =>
  stacks
    .filter(({ t, until }) => t <= at && at < until)
    .map(({ status, t, amount }) => [status, Math.max(t, from), amount].join(' '))
    .sort();

/** The stacks on an enemy that ended before it became the target. */
const endedBefore = ({ stacks, targetedAt = 0 }: GroupEnemy) =>
  stacks.filter(({ until }) => until < targetedAt);

describe.each(['expected', 'montecarlo'])('each enemy’s statuses, in %s (ABA-591)', (mode) => {
  const { timeline, enemies } = fought(mode);

  it('are the timeline’s while it is the target', () => {
    expect(enemies.every(({ diedAt }) => diedAt !== undefined)).toBe(true);
    for (const enemy of enemies) {
      for (const at of momentsOf(enemy)) {
        expect(stacksAt(enemy.statuses, at)).toEqual(stacksAt(timeline.statuses, at));
        // One that landed on it before counts from when it became the target.
        const own = liveAt(enemy.stacks, at, enemy.targetedAt);
        expect(own).toEqual(liveAt(timeline.stacks, at));
        expect(own.length).toBeGreaterThan(0);
      }
    }
  });

  it('leave out of the timeline what ended before its enemy became the target', () => {
    const ended = enemies.flatMap(endedBefore);
    expect(ended.length).toBeGreaterThan(0);
    expect(timeline.stacks.every(({ t, until }) => t <= until)).toBe(true);
  });

  it('are its own while another is the target', () => {
    const [chief, grunt] = enemies;
    const before = (chief?.diedAt ?? 0) / 2;
    expect(stacksAt(chief?.statuses ?? [], before)).toHaveProperty('bleed');
    expect(Object.keys(stacksAt(grunt?.statuses ?? [], before))).toEqual(['poison']);
    expect(grunt?.stacks.some(({ t }) => t < before)).toBe(true);
  });

  it('end with its life', () => {
    for (const { diedAt = 0, statuses, stacks } of enemies) {
      expect(statuses.flatMap(({ steps }) => steps).every(({ t }) => t <= diedAt)).toBe(true);
      expect(stacks.every(({ until }) => until <= diedAt)).toBe(true);
    }
  });
});
