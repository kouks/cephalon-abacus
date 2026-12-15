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
  /** The weapon's attacks, to find a throw's recall explosion. */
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
const slamOf = (heavy: boolean) => (attack: LuaTable, context: MeleeContext) => ({
  ...named(attack, heavy ? 'heavy-slam' : 'slam', context),
  shotType: 'aoe',
  ...aoeOf(attack, { curve: 'linear' }),
  ...(heavy ? {} : { comboPoints: 2 }),
  flags: heavy ? ['isAoE', 'canCrit', 'heavy'] : ['isAoE', 'canCrit'],
});

/** A glaive's throw: 4 combo points (T-64), and it sets off its recall explosion (BIBLE §12). */
const throwOf = (attack: LuaTable, context: MeleeContext) => {
  const id = attackIdOf(stringAt(attack, 'AttackName') ?? '');
  const recall = `${id}-recall-explosion`;
  const recalls = context.siblings.some(
    (sibling) => attackIdOf(stringAt(sibling, 'AttackName') ?? '') === recall,
  );
  const punchThrough = numberAt(attack, 'PunchThrough');
  return {
    ...named(attack, id, context),
    shotType: 'projectile',
    ...field('range', numberAt(attack, 'Range')),
    ...field('projectileSpeed', numberAt(attack, 'ShotSpeed')),
    ...(punchThrough ? { punchThrough } : {}),
    comboPoints: 4,
    ...(recalls ? { linkedAttacks: [recall] } : {}),
    flags: ['canHeadshot', 'canCrit'],
  };
};

/** A throw's recall explosion, which is the glaive's heavy attack (BIBLE §12, ABA-88). */
const recallOf = (attack: LuaTable, context: MeleeContext) => ({
  ...named(attack, attackIdOf(stringAt(attack, 'AttackName') ?? ''), context),
  shotType: 'aoe',
  ...aoeOf(attack, {}),
  flags: ['isAoE', 'canCrit', 'heavy'],
});

/** An Incarnon form's own attack (Innodem's Dagger Projectile): a shot, as a gun's (BIBLE §14). */
export const formAttackOf = (attack: LuaTable, context: MeleeContext): Fields => ({
  ...named(attack, attackIdOf(stringAt(attack, 'AttackName') ?? ''), context),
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
  return name.endsWith(' Recall Explosion') ? recallOf : undefined;
};

/** Whether a rule maps the attack: on an Incarnon weapon, one that none does is its form's. */
export const hasRule = (attack: LuaTable): boolean => ruleOf(attack) !== undefined;

/**
 * One of the wiki's melee attacks, as ours, or a note that it is left out, which keeps no weapon out
 * (ABA-289): a glaive's bounce explosions come only with Volatile Rebound, which the library doesn't
 * have, and other attacks have no rule yet.
 */
export const meleeAttackOf = (attack: LuaTable, context: MeleeContext): readonly Fields[] => {
  const rule = ruleOf(attack);
  const name = stringAt(attack, 'AttackName') ?? '';
  if (rule === undefined) context.notes.add(`${LEFT_OUT}.${name}.Attacks`, 'no rule');
  return rule === undefined ? [] : [rule(attack, context)];
};
