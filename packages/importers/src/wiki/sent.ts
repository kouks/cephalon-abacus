import type { LuaTable } from './lua';
import type { MeleeContext } from './meleeAttacks';
import { explosionOf, formAttackOf } from './meleeAttacks';
import { field, numberAt, slugAt, stringAt } from './read';
import type { Sent } from './sentShots';
import { SENT } from './sentShots';

type Fields = Readonly<Record<string, unknown>>;

const sentBy = (gun: LuaTable) => SENT[slugAt(gun, 'Family') ?? ''];

const burstOf = ({ name }: Sent) => `${name} Explosion`;

/** Whether the wiki's attack is a shot its weapon's attacks send, its explosion or what it leaves. */
export const isSent = (attack: LuaTable, gun: LuaTable): boolean => {
  const sent = sentBy(gun);
  const name = stringAt(attack, 'AttackName');
  return sent !== undefined && [sent.name, burstOf(sent), sent.leaves].includes(name);
};

const isHeavy = ({ by }: Sent) => by.includes('heavy') || by.includes('second-heavy');

/** What sets the shot and its explosion apart from a swing: of base damage bonuses, the universal alone. */
const flagsOf = (sent: Sent) => [
  'canCrit',
  ...(isHeavy(sent) ? ['heavy'] : []),
  'universalDamage',
  ...(sent.inForm === undefined ? [] : ['formShot']),
];

/** None of a form's but in the form, whose passive sends it; a swing's adds no combo points. */
const formOf = (sent: Sent) => ({
  ...(sent.inForm === undefined ? {} : { multishot: 0 }),
  ...(isHeavy(sent) ? {} : { comboPoints: 0 }),
});

const explodingOf = (attack: LuaTable, context: MeleeContext, sent: Sent): Fields => ({
  ...explosionOf(true)(attack, context),
  ...formOf(sent),
  ...field('explosionDelay', numberAt(attack, 'EmbedDelay')),
  flags: ['isAoE', ...flagsOf(sent)],
});

/** The ground it leaves (the Caustacyst's pools): melee's own base damage bonuses alone reach it. */
const groundOf = (attack: LuaTable, context: MeleeContext): Fields => ({
  ...formAttackOf({ ...attack, ChargeTime: 0 }, context),
  gunCOMode: 'none',
  flags: ['meleeDamage'],
});

/** The shot, then its explosion or what it leaves if it has one. Its form's pages have Condition Overload multiply it. */
const shotsOf = (
  context: MeleeContext,
  sent: Sent,
): readonly [] | readonly [Fields, ...Fields[]] => {
  const called = (name: string) =>
    context.siblings.find((each) => stringAt(each, 'AttackName') === name);
  const [attack, burst] = [called(sent.name), called(burstOf(sent))];
  const ground = sent.leaves === undefined ? undefined : called(sent.leaves);
  if (attack === undefined) return [];
  const sets = [
    ...(burst === undefined ? [] : [explodingOf(burst, context, sent)]),
    ...(ground === undefined ? [] : [groundOf(ground, context)]),
  ];
  const shot = {
    // The swing that sends it has the wind-up.
    ...formAttackOf({ ...attack, ChargeTime: 0 }, context),
    ...formOf(sent),
    ...field('forcedProcs', sent.forcedProcs),
    ...(sent.inForm === undefined ? {} : { gunCOMode: 'multiplicative' }),
    ...(sets.length === 0 ? {} : { linkedAttacks: sets.map(({ id }) => id) }),
    flags: ['canHeadshot', ...flagsOf(sent)],
  };
  return [shot, ...sets];
};

/** The swing's timing with the shot's everything else: the Tenet Agendus's first heavy attack. */
const inPlaceOf = ({ id, name, trigger, chargeTime, afterCharge }: Fields, shot: Fields) => [
  { ...shot, id, name, trigger, chargeTime, afterCharge },
];

const linksOf = ({ linkedAttacks }: Fields): readonly unknown[] =>
  Array.isArray(linkedAttacks) ? linkedAttacks : [];

/** A weapon's attacks with the shot some of them send: set off by them, or in one's place. */
export const withSent = (
  attacks: readonly Fields[],
  gun: LuaTable,
  context: MeleeContext,
): readonly Fields[] => {
  const sent = sentBy(gun);
  const shots = sent === undefined ? [] : shotsOf(context, sent);
  const [shot] = shots;
  if (sent === undefined || shot === undefined) return attacks;
  const last = sent.by.at(-1);
  return attacks.flatMap((each) => {
    if (!sent.by.includes(String(each['id']))) return [each];
    if (sent.alone === true) return inPlaceOf(each, shot);
    const sending = { ...each, linkedAttacks: [...linksOf(each), shot['id']] };
    return [sending, ...(each['id'] === last ? shots : [])];
  });
};

/** The combos whose swings send it, for its `melee` block. */
export const sendingCombos = (gun: LuaTable) => field('swingsSetOff', sentBy(gun)?.combos);

/** Its form's passive that sends its shots: without it there are none (ABA-482). */
export const sentInForm = (gun: LuaTable) => {
  const value = sentBy(gun)?.inForm;
  if (value === undefined) return {};
  const condition = { trigger: 'incarnonFormActive', target: 'self' };
  const filter = { attackTags: ['formShot'] };
  return { innatePassives: [{ bucket: 'multishot', op: 'OVERRIDE', value, filter, condition }] };
};
