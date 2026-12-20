import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

/**
 * Metres from each target a melee player fights at, who moves to it, whatever the scenario's
 * distance: within the reach of every melee weapon, the shortest's 1 m (BIBLE §18, ABA-620).
 */
export const MELEE_DISTANCE = 1;

/** How far from each target a weapon's player stands where it moves to it: a melee weapon's. */
export const besideOf = (weapon: Pick<Weapon, 'melee'> | undefined) =>
  weapon?.melee === undefined ? undefined : MELEE_DISTANCE;

/** The scenario as its weapon fights it: a melee weapon beside each target, a gun as it says. */
export const standingFor = (scenario: Scenario, weapon: Pick<Weapon, 'melee'>): Scenario => {
  const beside = besideOf(weapon);
  return beside === undefined ? scenario : { ...scenario, distance: beside };
};
