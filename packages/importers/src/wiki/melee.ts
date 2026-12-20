import type { StanceClass, WeaponClass } from '@abacus/data/schema/weaponClass';
import { stanceClassSchema, weaponClassSchema } from '@abacus/data/schema/weaponClass';

import type { GunContext } from './gun';
import type { Classed } from './heavy';
import { heavyOf, scaledTo } from './heavy';
import type { LuaTable } from './lua';
import { attackOrShotOf } from './gunblade';
import { formAttackOf, hasRule } from './meleeAttacks';
import { isIncarnonMelee, meleeFormOf } from './incarnon';
import type { Mapped } from './overrides';
import type { Notes } from './read';
import { slotPolaritiesOf } from './polarity';
import { isSent, sendingCombos, sentInForm, withSent } from './sent';
import { isSetAside } from './setAside';
import { valenceOf } from './valence';
import { field, listAt, numberAt, slugAt, slugOf, stringAt } from './read';

type Fields = Readonly<Record<string, unknown>>;

/** "Heavy Blade" is `heavy-blade`: every melee class's slug is ours, or a note. */
const classOf = (gun: LuaTable, notes: Notes) => {
  const parsed = weaponClassSchema.safeParse(slugOf(stringAt(gun, 'Class') ?? ''));
  if (!parsed.success) notes.add('Class', stringAt(gun, 'Class'));
  return parsed.data;
};

/** Its class's stances, or its own: an exalted weapon's family, where it has one (ABA-447). */
const stanceClassOf = (gun: LuaTable, weaponClass: WeaponClass | undefined) => {
  const family = slugAt(gun, 'Family');
  const own = weaponClass === 'exalted-weapon' && stanceClassSchema.safeParse(family).success;
  return stanceClassSchema.safeParse(own ? family : weaponClass).data;
};

/** Its slide attack: 2 combo points (ABA-88), flagged for what reaches slides alone (ABA-502). */
const slideOf = (gun: LuaTable, normal: Fields) => {
  const total = numberAt(gun, 'SlideAttack');
  if (!total) return [];
  const damage = scaledTo(normal, total);
  const flags = [...((normal['flags'] as readonly string[] | undefined) ?? []), 'slide'];
  return [{ ...normal, id: 'slide', name: 'Slide Attack', damage, comboPoints: 2, flags }];
};

const attacksOf = (
  all: readonly LuaTable[],
  gun: LuaTable,
  context: Classed,
): readonly Fields[] => {
  const [normal, ...rest] = all
    .filter((attack) => !isSent(attack, gun) && !isSetAside(attack, context))
    .flatMap((attack) => attackOrShotOf(attack, context));
  if (normal?.['id'] !== 'normal')
    return [normal, ...rest].filter((attack) => attack !== undefined);
  const own = [normal, ...heavyOf(gun, normal, context), ...slideOf(gun, normal), ...rest];
  return withSent(own, gun, context);
};

/** Its `melee` block: the stats a combo reads, and its slam and second heavy attack, if it has them. */
const meleeBlockOf = (
  gun: LuaTable,
  stanceClass: StanceClass | undefined,
  attacks: ReturnType<typeof attacksOf>,
) => {
  const has = (wanted: string) => attacks.some(({ id }) => id === wanted);
  return {
    range: numberAt(gun, 'MeleeRange'),
    comboDuration: numberAt(gun, 'ComboDur'),
    followThrough: numberAt(gun, 'FollowThrough'),
    stanceClass,
    ...(has('slam') ? { slam: 'slam' } : {}),
    ...field('ranged', attacks.find((attack) => attack['inCombo'] === true)?.['id']),
    ...(has('second-heavy') ? { secondHeavy: 'second-heavy' } : {}),
    ...sendingCombos(gun),
  };
};

/** One of the wiki's melee weapons, as ours (BIBLE §4, §12); the schema checks it after overrides. */
export const meleeOf = (gun: LuaTable, { notes, gameVersion, procs }: GunContext): Mapped => {
  const name = stringAt(gun, 'Name') ?? '';
  const weaponClass = classOf(gun, notes);
  const siblings = listAt(gun, 'Attacks').filter(
    (attack): attack is LuaTable => typeof attack === 'object' && attack !== null,
  );
  const context = { notes, procs, siblings, weaponClass };
  const isForm = (attack: LuaTable) => isIncarnonMelee(gun) && !hasRule(attack);
  const attacks = attacksOf(
    siblings.filter((attack) => !isForm(attack)),
    gun,
    context,
  );
  const form = siblings.filter(isForm).map((attack) => formAttackOf(attack, context));
  const tags = listAt(gun, 'CompatibilityTags');
  return {
    id: slugOf(name),
    name,
    ...field('uniqueName', stringAt(gun, 'InternalName')),
    source: `https://wiki.warframe.com/w/${(stringAt(gun, 'Link') ?? name).replaceAll(' ', '_')}`,
    gameVersion,
    slot: 'melee',
    class: weaponClass === undefined ? [] : [weaponClass],
    ...(tags.length === 0 ? {} : { compatTags: tags }),
    ...field('family', slugAt(gun, 'Family')),
    maxRank: numberAt(gun, 'MaxRank'),
    ...valenceOf(gun),
    ...slotPolaritiesOf(gun, notes),
    ...(weaponClass === 'exalted-weapon' ? { scalesWithAbilityStrength: true } : {}),
    melee: meleeBlockOf(gun, stanceClassOf(gun, weaponClass), attacks),
    attacks,
    ...sentInForm(gun),
    ...meleeFormOf(gun, form, notes),
  };
};
