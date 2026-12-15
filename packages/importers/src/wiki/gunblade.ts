import type { LuaTable } from './lua';
import type { MeleeContext } from './meleeAttacks';
import { formAttackOf } from './meleeAttacks';
import { field, numberAt, stringAt } from './read';

type Fields = Readonly<Record<string, unknown>>;

/** What a gunblade's heavy attack takes from its gun's shot, besides its pellets. */
const SHOT_PARTS = [
  'damage',
  'shotType',
  'critChance',
  'critMultiplier',
  'statusChance',
  'range',
  'falloff',
  'projectileSpeed',
];

const partsOf = (shot: Fields, ranged: LuaTable) => ({
  ...Object.fromEntries(SHOT_PARTS.filter((key) => key in shot).map((key) => [key, shot[key]])),
  multishot: numberAt(ranged, 'Multishot') ?? 1,
  ...field('punchThrough', numberAt(ranged, 'PunchThrough')),
});

/**
 * What a heavy attack's hits are shares of. A gunblade's fires its gun, the wiki's Ranged Attack, so
 * each hit is a shot of its pellets, each the share × one, at the shot's crit and status (T-109,
 * ABA-395); a gunblade without one is a note. Any other class's are its normal attack's.
 */
export const heavyBaseOf = (
  normal: Fields,
  context: MeleeContext & { readonly weaponClass: string | undefined },
): Fields => {
  if (context.weaponClass !== 'gunblade') return normal;
  const ranged = context.siblings.find(
    (attack) => stringAt(attack, 'AttackName') === 'Ranged Attack',
  );
  if (ranged === undefined) context.notes.add('Heavy Attack.Ranged Attack', 'none');
  return ranged === undefined
    ? normal
    : { ...normal, ...partsOf(formAttackOf(ranged, context), ranged) };
};
