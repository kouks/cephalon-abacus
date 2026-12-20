import type { LuaTable } from './lua';
import type { MeleeContext } from './meleeAttacks';
import { formAttackOf } from './meleeAttacks';
import { slugAt, stringAt } from './read';

type Fields = Readonly<Record<string, unknown>>;

/** A shot a weapon's heavy attacks send, by the wiki's name for it. */
type Sent = {
  readonly name: string;
  /** The heavy attacks that send it, by id. */
  readonly by: readonly string[];
  /** Nothing swings beside it: it takes the attack's place. */
  readonly alone?: true;
  readonly forcedProcs: readonly Fields[];
};

const IMPACT = { status: 'knockback', count: 1 };

/**
 * The shots by the family of the weapon that sends them (ABA-479), each as its page says it: which of
 * the heavy attacks send it, whether one swings too and what it forces are the stance module's, whose
 * entries of these weapons have both hits.
 */
const SENT: Readonly<Record<string, Sent>> = {
  'tenet-agendus': {
    name: 'Energy Disk',
    by: ['heavy'],
    alone: true,
    forcedProcs: [{ ...IMPACT, within: 20 }],
  },
  'tenet-grigori': { name: 'Energy Disk', by: ['second-heavy'], forcedProcs: [IMPACT] },
  caustacyst: { name: 'Corrosive Wave', by: ['heavy', 'second-heavy'], forcedProcs: [IMPACT] },
};

const sentBy = (gun: LuaTable) => SENT[slugAt(gun, 'Family') ?? ''];

/** Whether the wiki's attack is a shot its weapon's heavy attacks send. */
export const isSent = (attack: LuaTable, gun: LuaTable): boolean =>
  stringAt(attack, 'AttackName') === sentBy(gun)?.name;

/** The shot: × the combo as its heavy attack is, and of base damage bonuses the universal alone. */
const shotOf = (attack: LuaTable, context: MeleeContext, { forcedProcs }: Sent): Fields => ({
  // The swing that sends it has the wind-up.
  ...formAttackOf({ ...attack, ChargeTime: 0 }, context),
  forcedProcs,
  flags: ['canHeadshot', 'canCrit', 'heavy', 'universalDamage'],
});

/** The swing's timing with the shot's everything else: the Tenet Agendus's first heavy attack. */
const inPlaceOf = ({ id, name, trigger, chargeTime, afterCharge }: Fields, shot: Fields) => [
  { ...shot, id, name, trigger, chargeTime, afterCharge },
];

/** A weapon's attacks with the shot its heavy attacks send: set off by them, or in one's place. */
export const withSent = (
  attacks: readonly Fields[],
  gun: LuaTable,
  context: MeleeContext,
): readonly Fields[] => {
  const sent = sentBy(gun);
  const attack = context.siblings.find((each) => isSent(each, gun));
  if (sent === undefined || attack === undefined) return attacks;
  const shot = shotOf(attack, context, sent);
  const last = sent.by.at(-1);
  return attacks.flatMap((each) => {
    if (!sent.by.includes(String(each['id']))) return [each];
    if (sent.alone === true) return inPlaceOf(each, shot);
    return [{ ...each, linkedAttacks: [shot['id']] }, ...(each['id'] === last ? [shot] : [])];
  });
};
