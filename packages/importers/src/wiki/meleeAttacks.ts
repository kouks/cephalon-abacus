import { attackIdOf, damageOf, forcedOf, leftAfter } from './attackParts';
import { LEFT_OUT } from './firingModes';
import { reachOf } from './gunAttack';
import type { LuaTable } from './lua';
import type { Notes } from './read';
import { field, numberAt, stringAt, tableAt } from './read';

/** What a melee attack's mapping needs from its weapon. */
export type MeleeContext = {
  readonly notes: Notes;
  /** The status each damage type procs, by the type's id. */
  readonly procs: ReadonlyMap<string, string>;
  /** The weapon's attacks, to find a throw's explosions. */
  readonly siblings: readonly LuaTable[];
};

type Fields = Readonly<Record<string, unknown>>;

/** A charge (a glaive's charged throw) waits for nothing after it; a heavy attack sets its own. */
const chargeOf = (attack: LuaTable) => {
  const chargeTime = numberAt(attack, 'ChargeTime') ?? 0;
  return chargeTime > 0
    ? { trigger: 'charge', chargeTime, afterCharge: 'none' }
    : { trigger: 'semi' };
};

/** What every melee attack has: one swing a trigger pull, which uses no ammo (BIBLE §12). */
const statsOf = (attack: LuaTable) => ({
  ...chargeOf(attack),
  multishot: 1,
  critChance: numberAt(attack, 'CritChance'),
  critMultiplier: numberAt(attack, 'CritMultiplier'),
  statusChance: numberAt(attack, 'StatusChance'),
  fireRate: numberAt(attack, 'FireRate'),
  ammoCost: 0,
});

const idOf = (attack: LuaTable) => attackIdOf(stringAt(attack, 'AttackName') ?? '');

const named = (attack: LuaTable, id: string, context: MeleeContext) => ({
  id,
  name: stringAt(attack, 'AttackName') ?? '',
  damage: damageOf(attack, context.notes),
  ...statsOf(attack),
  ...forcedOf(attack, context),
});

/** An explosion's reach from its centre: a slam's falls in a line (the wiki's Melee page, T-79). */
const aoeOf = (attack: LuaTable, curve: object) => {
  const falloff = tableAt(attack, 'Falloff') ?? {};
  const reduction = numberAt(falloff, 'Reduction');
  return {
    aoe: {
      radius: numberAt(falloff, 'EndRange'),
      centerPct: 1,
      edgePct: reduction === undefined ? undefined : leftAfter(reduction),
      ...curve,
    },
  };
};

const swingOf =
  (id: string) =>
  (attack: LuaTable, context: MeleeContext): Fields => ({
    ...named(attack, id, context),
    shotType: 'hitscan',
    flags: ['canHeadshot', 'canCrit'],
  });

const normalOf = swingOf('normal');

/** A slam adds 2 combo points; a heavy slam is × the combo and spends it (BIBLE §12). */
// Both are slams to Seismic Wave: its page says it raises Jat Kusar's heavy explosion (ABA-502).
const slamOf = (heavy: boolean) => (attack: LuaTable, context: MeleeContext) => ({
  ...named(attack, heavy ? 'heavy-slam' : 'slam', context),
  shotType: 'aoe',
  ...aoeOf(attack, { curve: 'linear' }),
  ...(heavy ? {} : { comboPoints: 2 }),
  flags: heavy ? ['isAoE', 'canCrit', 'heavy', 'slam'] : ['isAoE', 'canCrit', 'slam'],
});

/** A glaive's throw: 4 combo points (T-64), its explosions, and 3 bounces (BIBLE §12, §18). */
const throwOf = (attack: LuaTable, context: MeleeContext) => {
  const id = idOf(attack);
  const explosion = new RegExp(`^${id}-(bounce|recall)-explosion$`);
  const linked = context.siblings.map(idOf).filter((each) => explosion.test(each));
  const bounces = linked.some((each) => each.endsWith('-bounce-explosion')) ? 3 : undefined;
  const punchThrough = numberAt(attack, 'PunchThrough');
  return {
    ...named(attack, id, context),
    shotType: 'projectile',
    ...field('range', numberAt(attack, 'Range')),
    ...field('projectileSpeed', numberAt(attack, 'ShotSpeed')),
    ...(punchThrough ? { punchThrough } : {}),
    comboPoints: 4,
    ...field('bounces', bounces),
    ...(linked.length > 0 ? { linkedAttacks: linked } : {}),
    flags: ['canHeadshot', 'canCrit'],
  };
};

/** A throw's recall explosion, its heavy attack (ABA-88), or its bounce explosion (ABA-442). */
export const explosionOf = (heavy: boolean) => (attack: LuaTable, context: MeleeContext) => ({
  ...named(attack, idOf(attack), context),
  shotType: 'aoe',
  ...aoeOf(attack, {}),
  ...(heavy ? {} : { multishot: 0 }),
  flags: ['isAoE', 'canCrit', heavy ? 'heavy' : 'bounce'],
});

/** An Incarnon form's own attack (Innodem's Dagger Projectile): a shot, as a gun's (BIBLE §14). */
export const formAttackOf = (attack: LuaTable, context: MeleeContext): Fields => ({
  ...named(attack, idOf(attack), context),
  shotType: stringAt(attack, 'ShotType') === 'Projectile' ? 'projectile' : 'hitscan',
  ...field('projectileSpeed', numberAt(attack, 'ShotSpeed')),
  ...reachOf(attack, false, context.notes),
  flags: ['canHeadshot', 'canCrit'],
});

type AttackRule = (attack: LuaTable, context: MeleeContext) => Fields;

/** The rules by the attack's name: Shattered Lash's thrust is its normal attack (Pavel, ABA-440). */
const BY_NAME = new Map<string, AttackRule>([
  ['Normal Attack', normalOf],
  ['Damage', normalOf],
  ['Arcing Damage', swingOf('arcing-damage')],
  ['Slam Attack', slamOf(false)],
  ['Heavy Slam Attack', slamOf(true)],
]);

const ruleOf = (attack: LuaTable): AttackRule | undefined => {
  const name = stringAt(attack, 'AttackName') ?? '';
  const byName = BY_NAME.get(name);
  if (byName !== undefined) return byName;
  if (stringAt(attack, 'ShotType') === 'Thrown') return throwOf;
  if (name.endsWith(' Recall Explosion')) return explosionOf(true);
  return name.endsWith(' Bounce Explosion') ? explosionOf(false) : undefined;
};

/** Whether a rule maps the attack: on an Incarnon weapon, one that none does is its form's. */
export const hasRule = (attack: LuaTable): boolean => ruleOf(attack) !== undefined;

/** A melee attack as ours, or a note that one no rule maps is left out, not its weapon (ABA-289). */
export const meleeAttackOf = (attack: LuaTable, context: MeleeContext): readonly Fields[] => {
  const rule = ruleOf(attack);
  const name = stringAt(attack, 'AttackName') ?? '';
  if (rule === undefined) context.notes.add(`${LEFT_OUT}.${name}.Attacks`, 'no rule');
  return rule === undefined ? [] : [rule(attack, context)];
};
