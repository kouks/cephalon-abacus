import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import type { Assumptions } from '@/assumptions';
import { add, mod } from '@/testing/build';
import { groupSetupOf } from '@/testing/group';
import { attackOf, simulateBuild } from '@/testing/metrics';

/** A swing a second, with no procs, of a melee weapon with 2.9 m of range and 0.6 follow-through. */
const SWING = attackOf('normal', { statusChance: 0, ammoCost: 0, fireRate: 1 });
const MELEE = { range: 2.9, comboDuration: 5, followThrough: 0.6, stanceClass: 'heavy-blade' };

/**
 * A chief as the target, 10 m away, the player 1 m short of it at (0, 9); grunts 1.41 m and 2 m
 * from the player, one out of range at 3.16 m, and one 0.5 m behind the player.
 */
const HUDDLE = {
  placed: [
    { id: 'chief', x: 0, y: 10 },
    { id: 'grunt', x: 1, y: 10 },
    { id: 'grunt', x: 0, y: 11 },
    { id: 'grunt', x: 3, y: 10 },
    { id: 'grunt', x: 0, y: 8.5 },
  ],
  targeting: { rule: 'value' },
};

type Swung = {
  readonly scenario?: object;
  readonly modules?: readonly { readonly id: string }[];
  readonly assumptions?: Partial<Assumptions>;
  readonly change?: object;
};

const swing = ({ scenario = {}, modules = [], assumptions = {}, change = {} }: Swung) =>
  simulateBuild({
    ...groupSetupOf({
      attacks: [{ ...SWING, ...change }],
      modules,
      scenario: { duration: 0.5, distance: 1, group: HUDDLE, ...scenario },
    }),
    weaponChange: { melee: MELEE },
    assumptions,
  });

/** What each enemy took of the target's. */
const sharesOf = (result: ReturnType<typeof swing>) => {
  const taken = must(result.timeline.group, 'A group fight').enemies.map(
    ({ taken }) => taken.asTarget + taken.splash,
  );
  const [target = 0] = taken;
  expect(target).toBeGreaterThan(0);
  return taken.map((each) => each / target);
};

const closeTo = (shares: readonly number[]) =>
  shares.map((share): unknown => expect.closeTo(share, 9));

describe.each(['expected', 'montecarlo'])(
  'a melee swing over a huddle, in %s (BIBLE §18)',
  (mode) => {
    const scenario = { mode };

    it('deals the target all of it and the rest in reach follow-through’s share, nearest first', () => {
      expect(sharesOf(swing({ scenario }))).toEqual(closeTo([1, 0.6, 0.36, 0, 0]));
    });

    it('reaches behind the player too where its arc is a whole circle (T-137)', () => {
      const all = swing({ scenario, assumptions: { swingArc: false } });
      expect(sharesOf(all)).toEqual(closeTo([1, 0.36, 0.216, 0, 0.6]));
    });

    it('keeps all of it on each enemy in a slide', () => {
      const slide = { flags: ['canHeadshot', 'slide'] };
      expect(sharesOf(swing({ scenario, change: slide }))).toEqual(closeTo([1, 1, 1, 0, 0]));
    });

    it('reaches further with Reach’s range', () => {
      const reach = mod('reach', [add('range', 1.5, { op: 'ADD' })]);
      const shares = sharesOf(swing({ scenario, modules: [reach] }));
      expect(shares).toEqual(closeTo([1, 0.6, 0.36, 0.216, 0]));
    });

    it('adds to the combo for each enemy it hits', () => {
      const combo = swing({ scenario }).timeline.combo ?? [];
      expect(Math.max(...combo.map(({ value }) => value))).toBe(3);
    });

    it('clears a huddle faster than one enemy after another', () => {
      const long = { mode, duration: 60 };
      const { timeToKill = 0 } = swing({ scenario: long });
      // An attack with a range of its own is no swing: it hits its target alone.
      const alone = swing({ scenario: long, change: { range: 1 } }).timeToKill ?? 0;
      expect(timeToKill).toBeGreaterThan(0);
      expect(timeToKill).toBeLessThan(alone);
    });
  },
);
