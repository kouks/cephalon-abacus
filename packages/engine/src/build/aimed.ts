import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

/** The zoom level a build aims at: its weapon's first for `true`. Absent: from the hip. */
const zoomAimed = ({ aiming = false }: Scenario['build'], { zoomLevels = [] }: Weapon) => {
  if (aiming === true) return zoomLevels[0]?.zoom;
  return aiming === false ? undefined : aiming;
};

/**
 * The weapon as the build aims it (BIBLE §11): without the attacks only another zoom level sets
 * off, the Komorex's explosion but at 3.5x (ABA-439). The shot's link to it then finds nothing.
 */
export const asAimed = (weapon: Weapon, build: Scenario['build']): Weapon => {
  const zoom = zoomAimed(build, weapon);
  const attacks = weapon.attacks.filter((attack) => (attack.zoom ?? zoom) === zoom);
  return attacks.length === weapon.attacks.length ? weapon : { ...weapon, attacks };
};
