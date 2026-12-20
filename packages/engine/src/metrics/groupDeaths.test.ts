import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { add, mod } from '@/testing/build';
import { AT_LEVEL_1, groupSetupOf } from '@/testing/group';
import { attackOf, simulateBuild } from '@/testing/metrics';

/** 100 blast and half the dead enemy's health in 4 m, to nothing at its radius. */
const EXPLODES = {
  damage: { blast: 100 },
  health: { share: 0.5, type: 'blast' },
  radius: 4,
  fallsOff: true,
};

const explosive = (change: object = {}) =>
  mod('shells', [], { deathExplosion: { ...EXPLODES, ...change } });

type Fight = {
  readonly mode?: string;
  /** Each enemy, and how far it stands beside the first, which the one shot kills. */
  readonly beside: readonly (readonly [id: string, metres: number])[];
  readonly modules: readonly { readonly id: string }[];
  readonly enemy?: object;
  readonly attack?: object;
};

/** One shot that kills what it hits. */
const fightOf = ({ mode = 'expected', beside, modules, enemy = {}, attack = {} }: Fight) => {
  const placed = [['grunt', 0] as const, ...beside].map(([id, x]) => ({ id, x, y: 10 }));
  const shot = { damage: { impact: 10_000 }, statusChance: 0, fireRate: 0.01, ...attack };
  const scenario = {
    ...{ mode, duration: 10, group: { placed, targeting: { rule: 'density', radius: 0.1 } } },
    enemy: { id: 'grunt', ...AT_LEVEL_1, ...enemy },
  };
  return simulateBuild(groupSetupOf({ attacks: [attackOf('normal', shot)], modules, scenario }));
};

/** What each enemy but the first lost. */
const takenOf = (fight: Fight) =>
  must(fightOf(fight).timeline.group, 'A group')
    .enemies.slice(1)
    .map(({ taken }) => taken.asTarget + taken.splash);

const BRUTE_AT_2 = [['brute', 2]] as const;

describe.each(['expected', 'montecarlo'])(
  'an enemy the weapon kills exploding, in %s (BIBLE §18, ABA-640)',
  (mode) => {
    it('deals a flat damage and a share of its health around it, falling to none at the radius', () => {
      const beside = [
        ['brute', 1],
        ['brute', 2],
        ['brute', 4.01],
      ] as const;
      expect(takenOf({ mode, beside, modules: [explosive()] })).toEqual([225, 150, 0]);
      expect(takenOf({ mode, beside, modules: [] })).toEqual([0, 0, 0]);
    });

    it('is the same all over its radius where it says no falloff', () => {
      const modules = [mod('beam', [], { deathExplosion: { damage: { blast: 600 }, radius: 4 } })];
      expect(takenOf({ mode, beside: BRUTE_AT_2, modules })).toEqual([600]);
    });

    it('makes no explosion of those it kills, nor of those its extra hits’ statuses kill', () => {
      const beside = [
        ['grunt', 1],
        ['brute', 4.5],
      ] as const;
      const killing = explosive({ damage: { blast: 5000 } });
      expect(takenOf({ mode, beside, modules: [killing] })).toEqual([400, 0]);
      const toxin = { id: 'extra', damageType: 'toxin', pct: 0.3, factionRule: 'again' };
      const lash = mod('lash', [], {
        spawns: [{ ...toxin, procRule: 'always', critRule: 'never' }],
      });
      const [poisoned, far] = takenOf({ mode, beside, modules: [explosive(), lash] });
      expect(poisoned).toBe(400);
      expect(far).toBe(0);
    });
  },
);

describe('what raises such an explosion (Acid Shells’ page)', () => {
  it('is faction damage, and no other bonus', () => {
    const others = mod('others', [
      add('damage.base', 1),
      add('damage.element.blast', 1),
      add('multishot', 1),
      add('aoeRadius', 1),
      add('crit.chanceFlat', 1, { op: 'ADD' }),
      add('status.chance', 9),
    ]);
    const bane = mod('bane', [add('damage.faction.all', 0.5)]);
    const withThese = (modules: readonly { readonly id: string }[]) =>
      takenOf({ beside: BRUTE_AT_2, modules: [explosive(), ...modules] });
    expect(withThese([others])).toEqual([150]);
    expect(withThese([bane])).toEqual([225]);
  });

  it('is not the health that the Steel Path adds', () => {
    const modules = [explosive()];
    const enemy = { steelPath: true };
    expect(takenOf({ beside: BRUTE_AT_2, modules, enemy })).toEqual([150]);
  });

  it('is named by its mod in the trace and among what dealt the damage', () => {
    const result = fightOf({ beside: BRUTE_AT_2, modules: [explosive()] });
    const [, explosion] = result.trace;
    expect(explosion).toMatchObject({
      extraOf: { id: 'shells' },
      extraBase: { flat: 300, share: 1 },
      procs: [],
    });
  });
});
