import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { add, mod } from '@/testing/build';
import { groupSetupOf } from '@/testing/group';
import { attackOf, simulateBuild } from '@/testing/metrics';

/** How far along x, 10 m away, or both. */
type Place = number | readonly [x: number, y: number];

/** Brutes in a row 10 m away, the first the target, apart along x, or each where it says. */
const groupAt = (xs: readonly Place[]) => ({
  placed: xs
    .map((at) => (typeof at === 'number' ? [at, 10] : at))
    .map(([x, y]) => ({ id: 'brute', x, y })),
  targeting: { rule: 'value' },
});

type Fight = {
  readonly attacks: readonly object[];
  readonly xs: readonly Place[];
  readonly mode: string;
  readonly modules?: readonly { readonly id: string }[];
};

/** One shot or throw, no crits or procs, so each enemy's damage is a share of the target's. */
const fightOf = ({ attacks, xs, mode, modules = [] }: Fight) => {
  const scenario = { duration: 0.5, mode, group: groupAt(xs) };
  const fight = simulateBuild({ ...groupSetupOf({ attacks, modules, scenario }), modules });
  return must(fight.timeline.group, 'A group fight').enemies.map(({ taken }) => taken);
};

/** What each took, as a share of what the target took. */
const sharesOf = (fight: Fight) => {
  const [target, ...rest] = fightOf(fight);
  const all = target?.asTarget ?? 0;
  return [all > 0 ? 1 : 0, ...rest.map(({ splash }) => splash / all)];
};

const QUIET = { critChance: 0, statusChance: 0, fireRate: 0.01, damage: { impact: 10 } };

const BEAM = { rampStartPct: 1, rampTime: 0.1, decayDelay: 0, decayTime: 0 };

const beamOf = (chain: object) =>
  attackOf('beam', { ...QUIET, shotType: 'continuous', beam: { ...BEAM, chain } });

describe.each(['expected', 'montecarlo'])('beam chains in a group, in %s (BIBLE §18)', (mode) => {
  it('hops to the nearest within range of the one before, halving each time: the Amprex', () => {
    const amprex = beamOf({ targets: 3, range: 10, share: 0.5, hops: true });
    const shares = sharesOf({ attacks: [amprex], xs: [0, 8, 16, 24, 32], mode });
    [1, 0.5, 0.25, 0.125, 0].forEach((share, each) => expect(shares[each]).toBeCloseTo(share, 9));
  });

  it('reaches only those within range of the target, each at its share: the Kuva Nukor', () => {
    const nukor = beamOf({ targets: 2, range: 9, share: 0.5 });
    const shares = sharesOf({ attacks: [nukor], xs: [0, 8, 16, 3], mode });
    [1, 0.5, 0, 0.5].forEach((share, each) => expect(shares[each]).toBeCloseTo(share, 9));
  });
});

const THROW = attackOf('throw', {
  ...QUIET,
  shotType: 'projectile',
  range: 30,
  projectileSpeed: 1000,
  bounces: 3,
  linkedAttacks: ['boom'],
});

/** A bounce explosion of 1 m, which a mod sets off, as Volatile Rebound does. */
const BOOM = attackOf('boom', {
  ...QUIET,
  damage: { blast: 10 },
  shotType: 'aoe',
  multishot: 0,
  aoe: { radius: 1, centerPct: 1, edgePct: 1, losRequired: false },
  flags: ['isAoE', 'bounce'],
});

const REBOUND = mod('rebound', [
  add('multishot', 1, { op: 'OVERRIDE', filter: { attackTags: ['bounce'] } }),
]);

describe.each(['expected', 'montecarlo'])(
  'a glaive’s bounces in a group, in %s (BIBLE §18)',
  (mode) => {
    it('hits its target and the two nearest after it, each in full, and stops at its range', () => {
      const shares = sharesOf({ attacks: [THROW, BOOM], xs: [0, 3, 6, 9], mode });
      expect(shares).toEqual([1, 1, 1, 0]);
      expect(sharesOf({ attacks: [THROW, BOOM], xs: [0, 31], mode })).toEqual([1, 0]);
    });

    it('hits its target alone with Volatile Quick Return’s -4 bounces', () => {
      const quick = mod('quick', [add('bounces', -4, { op: 'ADD' })]);
      const shares = sharesOf({ attacks: [THROW, BOOM], xs: [0, 3], mode, modules: [quick] });
      expect(shares).toEqual([1, 0]);
    });

    it('goes through every enemy on its line and bounces to others, unless it bursts (ABA-596)', () => {
      const through = { ...THROW, throughBodies: 'all', linkedAttacks: ['boom', 'recall'] };
      const recall = { ...BOOM, id: 'recall', multishot: 1, flags: ['isAoE'] };
      const attacks = [through, BOOM, recall];
      const xs: readonly Place[] = [0, [0, 12], [0, 14], [0, 16], 3, 6, 9];
      const reached = (modules: Fight['modules'] = []) =>
        fightOf({ attacks, xs, mode, modules }).map(({ asTarget, splash }) =>
          asTarget + splash > 0 ? 1 : 0,
        );
      expect(reached()).toEqual([1, 1, 1, 1, 1, 1, 0]);
      expect(reached([REBOUND])).toEqual([1, 1, 1, 0, 0, 0, 0]);
    });

    it('sets its bounce explosion off on each enemy it bounces on', () => {
      const plain = fightOf({ attacks: [THROW, BOOM], xs: [0, 3, 6], mode });
      const booming = fightOf({ attacks: [THROW, BOOM], xs: [0, 3, 6], mode, modules: [REBOUND] });
      const [target, ...rest] = booming;
      const boom = (target?.asTarget ?? 0) - (plain[0]?.asTarget ?? 0);
      expect(boom).toBeGreaterThan(0);
      rest.forEach((taken, each) =>
        expect(taken.splash).toBeCloseTo((plain[each + 1]?.splash ?? 0) + boom, 9),
      );
    });
  },
);
