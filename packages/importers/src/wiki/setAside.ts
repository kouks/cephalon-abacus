import { LEFT_OUT } from './firingModes';
import type { LuaTable } from './lua';
import type { MeleeContext } from './meleeAttacks';
import { stringAt } from './read';
import { isThrownPart } from './thrownHeavy';

/** The wiki's melee attacks the library leaves out, and why. */
const LEFT_OUT_WHY = new Map([
  ['Energy Disk', "melee damage mods don't reach it (ABA-479)"],
  ['Corrosive Wave', "melee damage mods don't reach it (ABA-479)"],
  ['Corrosive Pool', 'it lingers (ABA-466)'],
  [
    'Glass Explosion',
    'it goes off only on enemies an aim-glide aerial attack glassed, which no fight does (ABA-472)',
  ],
  ['Stormpath Slide Attack', "the slide's damage with a forced Lifted (Pavel, ABA-472)"],
  [
    'Gunshot Explosion',
    "no page has it, and its numbers are the Edun's explosion's (Pavel, ABA-472)",
  ],
  ['Hover Attack', 'an override has it, set off by the throw (ABA-472)'],
  ...[
    'Spectral Axe',
    'Spectral Axe Explosion',
    'Spectral Blade',
    'Spectral Blade Explosion',
    'Spectral Dagger',
    'Spectral Dagger Explosion',
  ].map((name) => [name, "an Incarnon Genesis form's attack (ABA-482)"] as const),
]);

/**
 * Whether no rule maps the wiki's attack: a heavy attack that throws, or what one sets off (Edun's
 * explosion), mapped as the heavy attack is, or one the library leaves out, noted with why.
 */
export const isSetAside = (attack: LuaTable, context: MeleeContext): boolean => {
  const name = stringAt(attack, 'AttackName') ?? '';
  const reason = LEFT_OUT_WHY.get(name);
  if (reason !== undefined) context.notes.add(`${LEFT_OUT}.${name}.Attacks`, reason);
  return reason !== undefined || isThrownPart(attack, context);
};
