import { heavyBaseOf } from './gunblade';
import type { HeavyHit } from './heavyTables';
import { HEAVY_HITS, HEAVY_PROCS, SECOND_HEAVY_HITS } from './heavyTables';
import type { LuaTable } from './lua';
import type { MeleeContext } from './meleeAttacks';
import { numberAt } from './read';
import { thrownHeaviesOf } from './thrownHeavy';

type Fields = Readonly<Record<string, unknown>>;

export type Classed = MeleeContext & { readonly weaponClass: string | undefined };

const totalOf = (attack: Fields) =>
  Object.values(attack['damage'] ?? {}).reduce<number>((sum, amount) => sum + Number(amount), 0);

/** The normal attack's types, scaled to the wiki's total for another attack (BIBLE §12). */
export const scaledTo = (normal: Fields, total: number): Fields => {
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

const FLAGS = ['canHeadshot', 'canCrit', 'heavy'];

const LATER_HITS = ['Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];

/** One of a class's heavy attacks: its hits, or, where it is one hit, its forced procs. */
type Heavy = {
  readonly id: string;
  readonly name: string;
  readonly hits: readonly HeavyHit[] | undefined;
  readonly procs: () => readonly string[];
};

/** A heavy hit after the first, which sets it off and spends the counter for it (ABA-90). */
const laterHitOf =
  (base: Fields, { id, name }: Heavy) =>
  ([share, procs = []]: HeavyHit, index: number) => {
    const ordinal = LATER_HITS[index] ?? String(index + 2);
    return {
      ...base,
      id: `${id}-${ordinal.toLowerCase()}-hit`,
      name: `${name} ${ordinal} Hit`,
      damage: scaledTo(base, share * totalOf(base)),
      ...procsOf(procs),
      flags: FLAGS,
    };
  };

/**
 * A heavy attack: wound up as a charge, × the combo, its class's hits and procs, or the weapon
 * data's total with its class's procs where it is one hit (ABA-87, ABA-290).
 */
const heavyAttackOf = (gun: LuaTable, base: Fields, heavy: Heavy) => {
  const [first, ...rest] = heavy.hits ?? [];
  const later = rest.map(laterHitOf(base, heavy));
  const total =
    first === undefined ? Number(numberAt(gun, 'HeavyAttack')) : first[0] * totalOf(base);
  const attack = {
    ...base,
    id: heavy.id,
    name: heavy.name,
    damage: scaledTo(base, total),
    trigger: 'charge',
    chargeTime: numberAt(gun, 'WindUp'),
    afterCharge: 'fireDelay',
    ...procsOf(first === undefined ? heavy.procs() : (first[1] ?? [])),
    ...(later.length === 0 ? {} : { linkedAttacks: later.map(({ id }) => id) }),
    flags: FLAGS,
  };
  return [attack, ...later];
};

/** Its class's forced procs on its one heavy hit, or a note where the class has no rule. */
const firstProcsOf = (weaponClass: string, notes: Classed['notes']) => () => {
  const statuses = HEAVY_PROCS[weaponClass];
  if (statuses === undefined) notes.add('Heavy Attack.ForcedProcs', weaponClass);
  return statuses ?? [];
};

/**
 * Its heavy attacks: the first, and the second, which follows it and a slide does too (ABA-396),
 * where its class has one. A gunblade's fire its gun (`heavyBaseOf`), and some throw (ABA-471).
 */
export const heavyOf = (gun: LuaTable, normal: Fields, context: Classed): readonly Fields[] => {
  if (!numberAt(gun, 'HeavyAttack')) return [];
  const thrown = thrownHeaviesOf(gun, context);
  if (thrown !== undefined) return thrown;
  const { weaponClass = '', notes } = context;
  const base = heavyBaseOf(normal, context);
  const hits = SECOND_HEAVY_HITS[weaponClass];
  const first = { id: 'heavy', name: 'Heavy Attack', hits: HEAVY_HITS[weaponClass] };
  const second = {
    id: 'second-heavy',
    name: 'Second Heavy Attack',
    hits,
    procs: () => [],
  };
  return [
    ...heavyAttackOf(gun, base, { ...first, procs: firstProcsOf(weaponClass, notes) }),
    ...(hits === undefined ? [] : heavyAttackOf(gun, base, second)),
  ];
};
