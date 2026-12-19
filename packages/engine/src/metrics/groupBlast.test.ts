import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { groupSetupOf } from '@/testing/group';
import { attackOf, simulateBuild } from '@/testing/metrics';

/** The enemy the stacks sit on at 10 m, one 3 m beside it, inside Blast's 5 m, and one 6 m off. */
const placedWith = (first: string) => [
  { id: first, x: 0, y: 10 },
  { id: 'grunt', x: 3, y: 10 },
  { id: 'grunt', x: 6, y: 10 },
];

type Fight = { readonly attack: object; readonly first?: string; readonly duration: number };

const fightOf = ({ attack, first = 'grunt', duration }: Fight, mode: string) =>
  simulateBuild(
    groupSetupOf({
      attacks: [attackOf('normal', { statusChance: 1, ...attack })],
      scenario: {
        duration,
        mode,
        group: { placed: placedWith(first), targeting: { rule: 'value' } },
      },
    }),
  );

const enemiesOf = (result: ReturnType<typeof fightOf>) =>
  must(result.timeline.group, 'A group fight').enemies;

/** Each Blast detonation's time, stacks and damage, and its share of the seed. */
const detonationsOf = ({ ticks }: ReturnType<typeof fightOf>) =>
  ticks
    .filter(({ status }) => status === 'detonate')
    .map(({ t, stacks, damage, factors }) => ({
      t,
      stacks: stacks.length,
      damage,
      coefficient: factors.find(({ name }) => name === 'coefficient')?.value,
    }));

describe.each(['expected', 'montecarlo'])(
  'Blast’s burst in a group, in %s (the wiki’s Blast page, T-58, BIBLE §18)',
  (mode) => {
    it('reaches the enemies within 5 m at 10 stacks, as one tick of 300% of each stack', () => {
      const attack = { damage: { blast: 1 }, multishot: 10, fireRate: 0.01 };
      const result = fightOf({ attack, duration: 1 }, mode);
      const detonations = detonationsOf(result);
      const [one] = detonations;
      const burst = detonations.filter(({ coefficient }) => coefficient === 3);
      expect(detonations.filter(({ coefficient }) => coefficient === 0.3)).toHaveLength(10);
      expect(burst.map(({ t, stacks }) => [t, stacks])).toEqual([[0, 10]]);
      expect(burst[0]?.damage).toBeCloseTo(100 * (one?.damage ?? 0), 5);
      const [, beside, away] = enemiesOf(result);
      expect(beside?.taken).toEqual({ asTarget: 0, splash: burst[0]?.damage });
      expect(away?.taken).toEqual({ asTarget: 0, splash: 0 });
    });

    it('bursts from an enemy that dies with stacks on it, and from none that never had them', () => {
      const attack = { damage: { blast: 100 }, fireRate: 1 };
      const result = fightOf({ attack, first: 'chief', duration: 1.5 }, mode);
      const [chief] = enemiesOf(result);
      const burst = detonationsOf(result).filter(({ coefficient }) => coefficient === 3);
      expect(burst).toEqual([{ t: chief?.diedAt, stacks: 2, damage: 600, coefficient: 3 }]);
      expect(enemiesOf(result)[2]?.taken).toEqual({ asTarget: 0, splash: 0 });
    });

    it('stays on the one enemy where the fight has no other', () => {
      const attack = { damage: { blast: 1 }, multishot: 10, fireRate: 0.01 };
      const result = simulateBuild({
        attacks: [attackOf('normal', { statusChance: 1, ...attack })],
        scenario: { duration: 1, mode, runs: 1 },
      });
      expect(detonationsOf(result).map(({ coefficient }) => coefficient)).not.toContain(3);
    });
  },
);
