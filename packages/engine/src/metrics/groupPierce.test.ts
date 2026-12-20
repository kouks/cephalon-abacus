import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import type { Assumptions } from '@/assumptions';
import { RIFLE, groupSetupOf } from '@/testing/group';
import { AOE, BLAST, GRENADE, simulateBuild } from '@/testing/metrics';

/** Grunts in single file, 1.5 m apart from 10 m away, and one beside the second, off the line. */
const FILE = {
  placed: [
    ...[10, 11.5, 13, 14.5].map((y) => ({ id: 'grunt', x: 0, y })),
    { id: 'grunt', x: 0.5, y: 11.5 },
  ],
  targeting: { rule: 'value' },
};

type Shot = {
  readonly attacks?: readonly object[];
  readonly scenario?: object;
  readonly assumptions?: Partial<Assumptions>;
};

const shoot = ({ attacks = [RIFLE], scenario = {}, assumptions = {} }: Shot) =>
  simulateBuild({
    ...groupSetupOf({ attacks, scenario: { duration: 0.1, group: FILE, ...scenario } }),
    assumptions,
  });

/** What each enemy took, as the target or not. */
const takenOf = (result: ReturnType<typeof shoot>) =>
  must(result.timeline.group, 'A group fight').enemies.map(
    ({ taken }) => taken.asTarget + taken.splash,
  );

const piercing = (punchThrough: number, change: object = {}) => [
  { ...RIFLE, punchThrough, ...change },
];

describe.each(['expected', 'montecarlo'])(
  'punch-through in single file, in %s (BIBLE §18)',
  (mode) => {
    const scenario = { mode };

    it('goes on through the target to two behind it with 1 m, as hits of their own', () => {
      const [target = 0, ...rest] = takenOf(shoot({ attacks: piercing(1), scenario }));
      expect(target).toBeGreaterThan(0);
      expect(rest).toEqual([target, target, 0, 0]);
    });

    it('stops at the target with 0.4 m, or without any', () => {
      const [target = 0, ...rest] = takenOf(shoot({ attacks: piercing(0.4), scenario }));
      expect(target).toBeGreaterThan(0);
      expect(rest).toEqual([0, 0, 0, 0]);
      expect(takenOf(shoot({ scenario })).slice(1)).toEqual([0, 0, 0, 0]);
    });

    it('reaches one behind with 1 m where a body takes 0.6 m (T-136)', () => {
      const shot = shoot({ attacks: piercing(1), scenario, assumptions: { bodyThickness: false } });
      const [target = 0, ...rest] = takenOf(shot);
      expect(rest).toEqual([target, 0, 0, 0]);
    });

    it('meets each enemy at its own distance, its falloff with it (heading for none)', () => {
      const falloff = { start: 10, end: 20, minPct: 0.5 };
      const [target = 0, second = 0, third = 0] = takenOf(
        shoot({ attacks: piercing(1, { falloff }), scenario }),
      );
      expect(second / target).toBeCloseTo(1 - 0.15, 9);
      expect(third / target).toBeCloseTo(1 - 0.3, 9);
    });

    it('takes the metres an attack loses for each enemy: an Exalted Blade wave’s 15 m', () => {
      const falloff = { start: 0, end: 75, minPct: 0 };
      const wave = piercing(40, { falloff, rangePerEnemy: 15 });
      const [target = 0, second = 0, third = 0] = takenOf(shoot({ attacks: wave, scenario }));
      const at = (metres: number) => 1 - metres / 75;
      expect(second / target).toBeCloseTo(at(10 + 1.5 + 15) / at(10), 9);
      expect(third / target).toBeCloseTo(at(10 + 3 + 30) / at(10), 9);
    });

    it('never goes through with a shot that explodes', () => {
      const shell = { ...GRENADE, statusChance: 0, punchThrough: 3 };
      const blast = { ...BLAST, statusChance: 0, aoe: { ...AOE, radius: 0.5 } };
      expect(takenOf(shoot({ attacks: [shell, blast], scenario })).slice(1)).toEqual([0, 0, 0, 0]);
    });

    it('leaves ground that hits whoever stands on it, its target dead or not (ABA-466)', () => {
      const pool = {
        ...RIFLE,
        ...{ id: 'pool', damage: { heat: 10 }, range: 12, throughBodies: 'all', width: 2 },
        repeats: { count: 3, every: 1 },
      };
      const poolsOn = (impact: number) =>
        takenOf(
          shoot({
            attacks: [
              { ...RIFLE, damage: { impact }, fireRate: 0.1, linkedAttacks: ['pool'] },
              pool,
            ],
            scenario: { mode, duration: 2.5 },
          }),
        );
      const [, second = 0, ...rest] = poolsOn(1);
      expect(second).toBeGreaterThan(0);
      // 12 m of it: those at 11.5 m, not those at 13 and 14.5 m.
      expect(rest).toEqual([0, 0, second]);
      expect(poolsOn(1000).slice(1)).toEqual([second, 0, 0, second]);
    });

    it('goes through with an explosion that never goes off: a glaive’s, without Volatile Rebound', () => {
      const shell = { ...GRENADE, statusChance: 0, punchThrough: 1 };
      const idle = { ...BLAST, statusChance: 0, multishot: 0 };
      const [target = 0, ...rest] = takenOf(shoot({ attacks: [shell, idle], scenario }));
      expect(target).toBeGreaterThan(0);
      expect(rest).toEqual([target, target, 0, 0]);
    });

    it('clears single file faster than the same build without it', () => {
      const long = { mode, duration: 30 };
      const { timeToKill = 0 } = shoot({ attacks: piercing(1), scenario: long });
      expect(timeToKill).toBeGreaterThan(0);
      expect(timeToKill).toBeLessThan(shoot({ scenario: long }).timeToKill ?? 0);
    });
  },
);
