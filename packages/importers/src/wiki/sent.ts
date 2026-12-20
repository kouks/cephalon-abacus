import type { ComboInput } from '@abacus/data/schema/stance';

import type { LuaTable } from './lua';
import type { MeleeContext } from './meleeAttacks';
import { explosionOf, formAttackOf } from './meleeAttacks';
import { field, numberAt, slugAt, stringAt } from './read';

type Fields = Readonly<Record<string, unknown>>;

/** A shot a weapon's attacks send, by the wiki's name for it, with the explosion it sets off. */
type Sent = {
  readonly name: string;
  /** The attacks that send it, by id. Heavy attacks' is × the combo as they are. */
  readonly by: readonly string[];
  /** Nothing swings beside it: it takes the attack's place. */
  readonly alone?: true;
  /** What it forces, where the data doesn't say. */
  readonly forcedProcs?: readonly Fields[];
  /** Its Incarnon form alone sends it, this many at once (ABA-482). */
  readonly inForm?: number;
  /** A stance's combos whose every swing sends it too. */
  readonly combos?: readonly ComboInput[];
};

const IMPACT = { status: 'knockback', count: 1 };

/**
 * The shots by the family of the weapon that sends them, each as its page says it. Which of the
 * Tenets' and Caustacyst's heavy attacks send theirs, whether one swings too and what it forces are
 * the stance module's, whose entries of these weapons have both hits (ABA-479).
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
  // Its aerial attacks send one at 2x too, which no fight makes (Pavel, ABA-482).
  'ack-brunt': { name: 'Spectral Axe', by: ['slide'], inForm: 1 },
  'ceramic-dagger': { name: 'Spectral Dagger', by: ['heavy', 'second-heavy'], inForm: 2 },
  hate: { name: 'Spectral Blade', by: ['normal'], inForm: 1, combos: ['neutral', 'forward'] },
};

const sentBy = (gun: LuaTable) => SENT[slugAt(gun, 'Family') ?? ''];

const burstOf = ({ name }: Sent) => `${name} Explosion`;

/** Whether the wiki's attack is a shot its weapon's attacks send, or its explosion. */
export const isSent = (attack: LuaTable, gun: LuaTable): boolean => {
  const sent = sentBy(gun);
  const name = stringAt(attack, 'AttackName');
  return sent !== undefined && (name === sent.name || name === burstOf(sent));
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

/** The shot, then its explosion if it has one. Its form's pages have Condition Overload multiply it. */
const shotsOf = (
  context: MeleeContext,
  sent: Sent,
): readonly [] | readonly [Fields, ...Fields[]] => {
  const called = (name: string) =>
    context.siblings.find((each) => stringAt(each, 'AttackName') === name);
  const [attack, burst] = [called(sent.name), called(burstOf(sent))];
  if (attack === undefined) return [];
  const bursts = burst === undefined ? [] : [explodingOf(burst, context, sent)];
  const shot = {
    // The swing that sends it has the wind-up.
    ...formAttackOf({ ...attack, ChargeTime: 0 }, context),
    ...formOf(sent),
    ...field('forcedProcs', sent.forcedProcs),
    ...(sent.inForm === undefined ? {} : { gunCOMode: 'multiplicative' }),
    ...(bursts.length === 0 ? {} : { linkedAttacks: bursts.map(({ id }) => id) }),
    flags: ['canHeadshot', ...flagsOf(sent)],
  };
  return [shot, ...bursts];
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
