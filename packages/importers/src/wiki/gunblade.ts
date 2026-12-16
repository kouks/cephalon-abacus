import type { LuaTable } from './lua';
import type { MeleeContext } from './meleeAttacks';
import { formAttackOf, meleeAttackOf } from './meleeAttacks';
import { field, numberAt, stringAt } from './read';

type Fields = Readonly<Record<string, unknown>>;
type Classed = MeleeContext & { readonly weaponClass: string | undefined };

/** What a gunblade's heavy attack takes from its gun's shot. */
const SHOT_PARTS = [
  'damage',
  'shotType',
  'critChance',
  'critMultiplier',
  'statusChance',
  'range',
  'falloff',
  'projectileSpeed',
  'multishot',
  'punchThrough',
];

/**
 * A gunblade's gun, the wiki's Ranged Attack, or a bayonet's, its Gunshot: a shot of its pellets,
 * which its combos' ranged hits fire (the Gunblade page, ABA-470; Harrowing Spire's page, Pavel,
 * ABA-472), and no firing mode of its own.
 */
const shotOf = (ranged: LuaTable, context: MeleeContext): Fields => ({
  ...formAttackOf(ranged, context),
  multishot: numberAt(ranged, 'Multishot') ?? 1,
  ...field('punchThrough', numberAt(ranged, 'PunchThrough')),
  inCombo: true,
});

/** The wiki's name for a class's gun. */
const GUNS: Readonly<Record<string, string>> = { gunblade: 'Ranged Attack', bayonet: 'Gunshot' };

const isShot = (attack: LuaTable, { weaponClass = '' }: Classed) =>
  GUNS[weaponClass] !== undefined && stringAt(attack, 'AttackName') === GUNS[weaponClass];

/** A melee attack as ours, a gunblade's shot among them. */
export const attackOrShotOf = (attack: LuaTable, context: Classed): readonly Fields[] =>
  isShot(attack, context) ? [shotOf(attack, context)] : meleeAttackOf(attack, context);

/**
 * What a heavy attack's hits are shares of. A gunblade's fires its gun, the wiki's Ranged Attack, so
 * each hit is a shot of its pellets, each the share × one, at the shot's crit and status (T-109,
 * ABA-395); a gunblade without one is a note. Any other class's are its normal attack's.
 */
export const heavyBaseOf = (normal: Fields, context: Classed): Fields => {
  if (context.weaponClass !== 'gunblade') return normal;
  const ranged = context.siblings.find((attack) => isShot(attack, context));
  if (ranged === undefined) {
    context.notes.add('Heavy Attack.Ranged Attack', 'none');
    return normal;
  }
  const shot = shotOf(ranged, context);
  return {
    ...normal,
    ...Object.fromEntries(SHOT_PARTS.flatMap((key) => (key in shot ? [[key, shot[key]]] : []))),
  };
};
