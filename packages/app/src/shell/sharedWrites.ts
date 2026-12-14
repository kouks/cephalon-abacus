import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { patchedBuild } from '@/combat/combat';
import { MELEE_AIM } from '@/melee/meleeSetup';
import { startingStance } from '@/melee/meleeWrites';

import { withRun, withTarget } from './answers';
import { type Builds, withCombat } from './builds';

/**
 * The scenario of the build on screen, with the settings the builds share. A melee weapon's hits
 * land as melee hits do, wherever the guns aim, and a build with nothing in its stance slot swings
 * its class's own combos, as the Melee dialog's None does (ABA-383).
 */
export const scenarioOf = (
  shared: Builds['shared'],
  build: Scenario['build'],
  library: Library | undefined,
): Scenario => {
  const weapon = library?.weapons.get(build.weaponId);
  if (library === undefined || weapon?.melee === undefined) return { ...shared, build };
  const stance = build.stance ?? startingStance({ weapon, stances: [...library.stances.values()] });
  return { ...shared, aim: MELEE_AIM, build: patchedBuild(build, { stance }) };
};

/**
 * The screen's writes of what the builds share: the run's settings, the combat settings and the
 * target. A melee build's aim stays its own, and the guns' stays theirs.
 */
export const sharedWritesOf = (
  state: Builds,
  setState: (next: Builds) => void,
  weapon: Weapon | undefined,
) => {
  const kept = (next: Scenario) =>
    weapon?.melee === undefined ? next : { ...next, aim: state.shared.aim };
  return {
    handleChange: (next: Scenario) => {
      setState({ ...state, shared: withRun(state.shared, next) });
    },
    handleCombat: (next: Scenario) => {
      setState(withCombat(state, kept(next)));
    },
    handleTarget: (next: Scenario) => {
      setState({ ...state, shared: withTarget(state.shared, kept(next)) });
    },
  };
};
