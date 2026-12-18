/** Made-up enemies of a group fight, and the test rifle's fight against them (BIBLE §18). */
import { enemy } from '@abacus/data/testing/fixtures';

import { attackOf, simulateBuild } from './metrics';

/** The test rifle with no procs, 8 shots a second. */
export const RIFLE = attackOf('normal', { statusChance: 0 });

export const GRUNT = { ...enemy, id: 'grunt', name: 'Grunt', baseHealth: 400 };
export const BRUTE = { ...enemy, id: 'brute', name: 'Brute', baseHealth: 1000, role: 'heavy' };
export const CHIEF = { ...enemy, id: 'chief', name: 'Chief', baseHealth: 200, role: 'eximus' };

export const AT_LEVEL_1 = { level: 1, steelPath: false, modifiers: [] };

export type GroupFight = {
  readonly scenario?: object;
  readonly modules?: readonly { readonly id: string }[];
  readonly attacks?: readonly object[];
};

/** The rifle against a level 1 grunt for 10 s, one run where it is Monte Carlo, unless it says otherwise. */
export const groupSetupOf = ({ scenario = {}, modules = [], attacks = [RIFLE] }: GroupFight) => ({
  attacks,
  modules,
  enemies: [GRUNT, BRUTE, CHIEF],
  scenario: { enemy: { id: 'grunt', ...AT_LEVEL_1 }, duration: 10, runs: 1, ...scenario },
});

/** The fight of `groupSetupOf`. */
export const fightGroupOf = (fight: GroupFight) => simulateBuild(groupSetupOf(fight));

/** A group of these enemies, a metre apart, 10 m away, by value. */
export const groupOf = (ids: readonly string[], change: object = {}) => ({
  placed: ids.map((id, index) => ({ id, x: index, y: 10 })),
  targeting: { rule: 'value' },
  ...change,
});
