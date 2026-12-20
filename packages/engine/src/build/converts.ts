import type { Library } from '@abacus/data/load/library';
import type { Attack } from '@abacus/data/schema/attack';
import type { Convert } from '@abacus/data/schema/convert';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Share } from './composition/pairPhysical';
import { conditionalKey } from './conditionals';
import type { Stacks } from './contributions';
import type { Equipped } from './equip';
import { isLetIn } from './spawns';
import type { Conversion } from './types';

/** The faction the scenario's enemy counts as: its own, or the scenario's (Clem's, ABA-186). */
const factionOf = ({ id, faction }: Scenario['enemy'], { enemies }: Library) =>
  faction ?? enemies.get(id)?.faction;

const elementOf = ({ to }: Convert, faction: string | undefined) => {
  if (typeof to === 'string') return to;
  return faction === undefined ? undefined : to[faction];
};

/** What the weapon's Incarnon form converts, while it is on: Ruvox's Impact (ABA-485). */
export const formConverts = ({ id, name, incarnon }: Weapon): readonly Conversion[] => {
  const converts = incarnon?.converts;
  if (converts === undefined || typeof converts.to !== 'string') return [];
  const during = conditionalKey(id, 'incarnonFormActive');
  return [{ ...converts, to: converts.to, source: { id, name }, during }];
};

/** What the equipped modules convert, to the element each names or the enemy's faction is weak to. */
export const collectConverts = (
  equipped: readonly Equipped[],
  enemy: Scenario['enemy'],
  library: Library,
): readonly Conversion[] => {
  const faction = factionOf(enemy, library);
  return equipped.flatMap(({ module }) => {
    const { converts } = module;
    const to = converts === undefined ? undefined : elementOf(converts, faction);
    if (converts === undefined || to === undefined) return [];
    return [{ ...converts, to, source: { id: module.id, name: module.name } }];
  });
};

type Reached = { readonly tags: ReadonlySet<string>; readonly stacks: Stacks };

/** The conversions done at this point that reach an attack of these tags, with these switches on. */
export const convertsAt = (
  converts: readonly Conversion[],
  at: Convert['at'],
  { tags, stacks }: Reached,
): readonly Conversion[] =>
  converts.filter(
    ({ at: done, filter, during }) =>
      done === at &&
      (filter === undefined || isLetIn(filter, tags)) &&
      (during === undefined || (stacks.get(during) ?? 0) > 0),
  );

const isFrom = ({ from }: Pick<Conversion, 'from'>, type: string) =>
  from.some((each) => each === type);

/** The attack's own damage with the base conversions done: their types' damage is the element's. */
export const convertedBase = (attack: Attack, converts: readonly Conversion[]): Attack =>
  converts.reduce((sofar, convert) => {
    const entries = Object.entries(sofar.damage);
    const moved = entries.filter(([type]) => isFrom(convert, type));
    if (moved.length === 0) return sofar;
    const amount = moved.reduce((sum, [, each]) => sum + each, sofar.damage[convert.to] ?? 0);
    const kept = Object.fromEntries(entries.filter(([type]) => !isFrom(convert, type)));
    return { ...sofar, damage: { ...kept, [convert.to]: amount } };
  }, attack);

/** The shares with the modded conversions done: their types' shares, mods and all, are the element's. */
export const convertedShares = (
  shares: readonly Share[],
  converts: readonly Conversion[],
): readonly Share[] =>
  converts.reduce((sofar, convert) => {
    if (!sofar.some(({ type }) => isFrom(convert, type))) return sofar;
    const joined = sofar.filter(({ type }) => isFrom(convert, type) || type === convert.to);
    const ratio = joined.reduce((sum, share) => sum + share.ratio, 0);
    const effects = joined.flatMap((share) => share.effects);
    const parts = joined.flatMap((share) => share.parts);
    return [
      ...sofar.filter((share) => !joined.includes(share)),
      { type: convert.to, ratio, effects, parts },
    ];
  }, shares);
