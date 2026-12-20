import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { add, mod } from '@/testing/build';
import { AT_LEVEL_1, groupSetupOf } from '@/testing/group';
import { attackOf, simulateBuild } from '@/testing/metrics';

/** 30 Toxin a second in 5 m, for 4 s, by ability strength, range and duration. */
const CLOUD = { damage: { toxin: 30 }, radius: 5, lasts: [4], byAbility: true };

const cloudy = (change: object = {}) =>
  mod('cloud', [], { deathExplosion: { ...CLOUD, ...change } });

type Fight = {
  readonly mode?: string;
  /** Each brute's metres beside the grunt that the one shot kills. */
  readonly beside?: readonly number[];
  readonly modules?: readonly { readonly id: string }[];
  readonly build?: object;
  readonly duration?: number;
};

const fightOf = (fight: Fight) => {
  const {
    mode = 'expected',
    beside = [2],
    modules = [cloudy()],
    build = {},
    duration = 10,
  } = fight;
  const others = beside.map((x) => ({ id: 'brute', x, y: 10 }));
  const shot = { damage: { impact: 10_000 }, statusChance: 0, fireRate: 0.01 };
  const scenario = {
    ...{ mode, duration, enemy: { id: 'grunt', ...AT_LEVEL_1 } },
    group: {
      placed: [{ id: 'grunt', x: 0, y: 10 }, ...others],
      targeting: { rule: 'density', radius: 0.1 },
    },
  };
  const setup = groupSetupOf({ attacks: [attackOf('normal', shot)], modules, scenario });
  return simulateBuild({ ...setup, build });
};

/** What each brute lost. */
const takenOf = (fight: Fight) =>
  must(fightOf(fight).timeline.group, 'A group')
    .enemies.slice(1)
    .map(({ taken }) => taken.asTarget + taken.splash);

describe.each(['expected', 'montecarlo'])(
  'a cloud an enemy leaves as it dies, in %s (Contagion Cloud, ABA-642)',
  (mode) => {
    it('deals its damage at once and each second after, to those within its radius', () => {
      expect(takenOf({ mode, beside: [2, 4.9, 5.1] })).toEqual([120, 120, 0]);
      expect(takenOf({ mode, duration: 1.5 })).toEqual([60]);
    });

    it('names its module on each hit, inflicts nothing and meets no trigger', () => {
      const { trace } = fightOf({ mode });
      const clouds = trace.filter(({ extraOf }) => extraOf?.id === 'cloud');
      expect(clouds.map(({ t }) => t)).toEqual([0, 1, 2, 3]);
      expect(clouds.every(({ procs }) => procs.length === 0)).toBe(true);
    });

    it('is as strong, wide and lasting as the Warframe’s abilities', () => {
      const build = { abilityStrength: 2, abilityRange: 1.5, abilityDuration: 1.45 };
      // 4 s × 1.45 is 5.8 s: five hits of 60, 7.5 m around.
      expect(takenOf({ mode, beside: [7.4, 7.6], build })).toEqual([300, 0]);
    });

    it('takes nothing of the weapon’s mods, but Roar', () => {
      const mods = mod('mods', [add('damage.base', 1), add('damage.faction.grineer', 0.3)]);
      expect(takenOf({ mode, modules: [cloudy(), mods] })).toEqual([120]);
      const roar = mod('roar', [add('damage.faction.all', 0.5)]);
      expect(takenOf({ mode, modules: [cloudy(), roar] })).toEqual([180]);
    });
  },
);

it('is twice as strong on the kills of the slots it names', () => {
  expect(takenOf({ modules: [cloudy({ doubledFor: ['primary'] })] })).toEqual([240]);
  expect(takenOf({ modules: [cloudy({ doubledFor: ['melee'] })] })).toEqual([120]);
});

it('leaves no cloud for those it kills', () => {
  const modules = [cloudy({ damage: { toxin: 5000 } })];
  const [near, far] = takenOf({ modules, beside: [4, 8] });
  expect(near).toBeGreaterThan(0);
  expect(far).toBe(0);
});
