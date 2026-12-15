import { weaponClassSchema } from '@abacus/data/schema/weaponClass';

import type { GunContext } from './gun';
import { heavyBaseOf } from './gunblade';
import type { LuaTable } from './lua';
import { formAttackOf, hasRule, meleeAttackOf } from './meleeAttacks';
import { isIncarnonMelee, meleeFormOf } from './incarnon';
import type { MeleeContext } from './meleeAttacks';
import type { Mapped } from './overrides';
import type { Notes } from './read';
import { slotPolaritiesOf } from './polarity';
import { valenceOf } from './valence';
import { field, listAt, numberAt, slugAt, slugOf, stringAt } from './read';
import type { HeavyHit } from './vocabulary';
import { HEAVY_HITS, HEAVY_PROCS } from './vocabulary';

type Fields = Readonly<Record<string, unknown>>;

/** "Heavy Blade" is `heavy-blade`: every melee class's slug is ours, or a note. */
const classOf = (gun: LuaTable, notes: Notes) => {
  const parsed = weaponClassSchema.safeParse(slugOf(stringAt(gun, 'Class') ?? ''));
  if (!parsed.success) notes.add('Class', stringAt(gun, 'Class'));
  return parsed.data;
};

const totalOf = (attack: Fields) =>
  Object.values(attack['damage'] ?? {}).reduce<number>((sum, amount) => sum + Number(amount), 0);

/** The normal attack's types, scaled to the wiki's total for another attack (BIBLE §12). */
const scaledTo = (normal: Fields, total: number): Fields => {
  const scale = total / totalOf(normal);
  return Object.fromEntries(
    Object.entries(normal['damage'] ?? {}).map(([type, amount]) => [
      type,
      Math.round(Number(amount) * scale * 1e6) / 1e6,
    ]),
  );
};

const procsOf = (statuses: readonly string[]) =>
  statuses.length === 0 ? {} : { forcedProcs: statuses.map((status) => ({ status, count: 1 })) };

/** Its class's forced procs on its one heavy hit, or a note where the class has no rule. */
const heavyProcsOf = (weaponClass: string, notes: Notes) => {
  const statuses = HEAVY_PROCS[weaponClass];
  if (statuses === undefined) notes.add('Heavy Attack.ForcedProcs', weaponClass);
  return statuses ?? [];
};

const LATER_HITS = ['Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];

/** A heavy hit after the first, which sets it off and spends the counter for it (ABA-90). */
const laterHitOf =
  (normal: Fields) =>
  ([share, procs = []]: HeavyHit, index: number) => {
    const ordinal = LATER_HITS[index] ?? String(index + 2);
    return {
      ...normal,
      id: `heavy-${ordinal.toLowerCase()}-hit`,
      name: `Heavy Attack ${ordinal} Hit`,
      damage: scaledTo(normal, share * totalOf(normal)),
      ...procsOf(procs),
      flags: ['canHeadshot', 'canCrit', 'heavy'],
    };
  };

/** Its heavy attack: wound up as a charge, × the combo, its class's hits and procs (ABA-87, ABA-290). */
const heavyOf = (gun: LuaTable, normal: Fields, { notes, weaponClass = '' }: Classed) => {
  const total = numberAt(gun, 'HeavyAttack');
  if (!total) return [];
  const [first, ...rest] = HEAVY_HITS[weaponClass] ?? [];
  const later = rest.map(laterHitOf(normal));
  const heavy = {
    ...normal,
    id: 'heavy',
    name: 'Heavy Attack',
    damage: scaledTo(normal, first === undefined ? total : first[0] * totalOf(normal)),
    trigger: 'charge',
    chargeTime: numberAt(gun, 'WindUp'),
    afterCharge: 'fireDelay',
    ...procsOf(first === undefined ? heavyProcsOf(weaponClass, notes) : (first[1] ?? [])),
    ...(later.length === 0 ? {} : { linkedAttacks: later.map(({ id }) => id) }),
    flags: ['canHeadshot', 'canCrit', 'heavy'],
  };
  return [heavy, ...later];
};

/** Its slide attack: 2 combo points (ABA-88). */
const slideOf = (gun: LuaTable, normal: Fields) => {
  const total = numberAt(gun, 'SlideAttack');
  if (!total) return [];
  const damage = scaledTo(normal, total);
  return [{ ...normal, id: 'slide', name: 'Slide Attack', damage, comboPoints: 2 }];
};

type Classed = MeleeContext & { readonly weaponClass: string | undefined };

const attacksOf = (
  all: readonly LuaTable[],
  gun: LuaTable,
  context: Classed,
): readonly Fields[] => {
  const [normal, ...rest] = all.flatMap((attack) => meleeAttackOf(attack, context));
  if (normal?.['id'] !== 'normal')
    return [normal, ...rest].filter((attack) => attack !== undefined);
  const heavy = heavyOf(gun, heavyBaseOf(normal, context), context);
  return [normal, ...heavy, ...slideOf(gun, normal), ...rest];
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
    melee: {
      range: numberAt(gun, 'MeleeRange'),
      comboDuration: numberAt(gun, 'ComboDur'),
      followThrough: numberAt(gun, 'FollowThrough'),
      stanceClass: weaponClass,
      ...(attacks.some(({ id }) => id === 'slam') ? { slam: 'slam' } : {}),
    },
    attacks,
    ...meleeFormOf(gun, form, notes),
  };
};
