import { LEFT_OUT } from './firingModes';
import type { LuaTable } from './lua';
import type { MeleeContext } from './meleeAttacks';
import { explosionOf, formAttackOf, hasRule } from './meleeAttacks';
import { field, numberAt, stringAt } from './read';

type Fields = Readonly<Record<string, unknown>>;

/**
 * Heavy attacks that throw or shoot, by the wiki's attack, and which heavy attack each is (their
 * pages, Pavel, ABA-471). Where one is every heavy attack, the weapon has no second.
 */
const THROWN = new Map([
  ['First Heavy Attack - Ethereal Daggers', 'heavy'],
  ['Second Heavy Attack - Ethereal Daggers', 'second-heavy'],
  ['First Heavy Attack - Toxic Spines', 'heavy'],
  ['Second Heavy Attack - Toxic Spines', 'second-heavy'],
  ['First Shockwave', 'heavy'],
  ['Second Shockwave', 'second-heavy'],
  ['Charged Projectile', 'heavy'],
  ['Polearm Throw', 'heavy'],
  ['Heavy Attack Glaive', 'heavy'],
]);

const NAMES: Readonly<Record<string, string>> = {
  heavy: 'Heavy Attack',
  'second-heavy': 'Second Heavy Attack',
};

/** Attacks that wait for the engine, and why (ABA-471). */
const WAITING = new Map([
  ['Energy Disk', "melee damage mods don't reach it (ABA-479)"],
  ['Corrosive Wave', "melee damage mods don't reach it (ABA-479)"],
  ['Corrosive Pool', 'it lingers (ABA-466)'],
]);

const slotOf = (attack: LuaTable) => THROWN.get(stringAt(attack, 'AttackName') ?? '');

/** The thrown heavy attack that sets it off: not a slam, which the data gives a parent too. */
const throwOf = (attack: LuaTable, { siblings }: MeleeContext) => {
  const index = numberAt(attack, 'AttackParentIndex');
  if (index === undefined || hasRule(attack)) return undefined;
  const parent = siblings.find((each) => numberAt(each, 'AttackIndex') === index);
  return parent !== undefined && slotOf(parent) !== undefined ? parent : undefined;
};

const isThrownPart = (attack: LuaTable, context: MeleeContext) =>
  slotOf(attack) !== undefined || throwOf(attack, context) !== undefined;

/**
 * Whether the wiki's attack is mapped as a heavy attack, or what one sets off (Edun's explosion), or
 * waits, noted with why: so no other rule maps it.
 */
export const isSetAside = (attack: LuaTable, context: MeleeContext): boolean => {
  const name = stringAt(attack, 'AttackName') ?? '';
  const reason = WAITING.get(name);
  if (reason !== undefined) context.notes.add(`${LEFT_OUT}.${name}.Attacks`, reason);
  return reason !== undefined || isThrownPart(attack, context);
};

/** A heavy attack that throws: the wiki's shot, wound up as a heavy attack, with what it sets off. */
const thrownOf =
  (gun: LuaTable, context: MeleeContext) =>
  (attack: LuaTable): readonly Fields[] => {
    const id = slotOf(attack) ?? 'heavy';
    const set = context.siblings
      .filter((each) => throwOf(each, context) === attack)
      .map((each) => explosionOf(true)(each, context));
    const heavy = {
      ...formAttackOf(attack, context),
      id,
      name: NAMES[id],
      multishot: numberAt(attack, 'Multishot') ?? 1,
      ...field('punchThrough', numberAt(attack, 'PunchThrough')),
      trigger: 'charge',
      chargeTime: numberAt(gun, 'WindUp'),
      afterCharge: 'fireDelay',
      ...(set.length === 0 ? {} : { linkedAttacks: set.map((each) => each.id) }),
      flags: ['canHeadshot', 'canCrit', 'heavy'],
    };
    return [heavy, ...set];
  };

/** Its heavy attacks where they throw or shoot, or undefined where they swing. */
export const thrownHeaviesOf = (
  gun: LuaTable,
  context: MeleeContext,
): readonly Fields[] | undefined => {
  const thrown = context.siblings.filter((attack) => slotOf(attack) !== undefined);
  return thrown.length === 0 ? undefined : thrown.flatMap(thrownOf(gun, context));
};
