import type { DamageType } from '@abacus/data/schema/damageType';
import type { Layer } from '@abacus/data/schema/damageTypeRule';
import type { Adaptation } from '@abacus/data/schema/enemy';

import type { Factor } from '@/trace/hitTrace';

import type { TierChance } from './crit/critTiers';
import { factor } from './factors/factor';

/** A Sentient's adaptation as a hit meets it: its rule, its most health, and the types it resists. */
export type Adapting = {
  readonly rule: Adaptation;
  readonly most: number;
  /** In the order it adapted to them. */
  readonly adapted: readonly DamageType[];
};

/** What it leaves of a type: × (1 − its resistance) × (1 − the lasting share), or all of it. */
export const resisted = ({ rule, adapted }: Adapting, type: DamageType): number => {
  const index = adapted.indexOf(type);
  if (index < 0) return 1;
  return (1 - (rule.resistances[index] ?? 0)) * (1 - rule.lasting);
};

/** The `adaptation` factor of each type, where the enemy adapts (the wiki's Sentient page). */
export const adaptationFactors = (
  types: Iterable<DamageType>,
  adapting: Adapting | undefined,
): readonly Factor[] =>
  adapting === undefined
    ? []
    : [...types].map((type) => ({ ...factor('adaptation', resisted(adapting, type)), type }));

/** The most one hit or tick deals to its health, from the band its health is in. Absent: no cap. */
export const hitCapOf = (adapting: Adapting | undefined, health: number): number | undefined => {
  if (adapting === undefined) return undefined;
  const left = health / adapting.most;
  const band = adapting.rule.hitCap.find(({ above }) => left > above);
  return band === undefined ? undefined : band.most * adapting.most;
};

type Where = { readonly layer: Layer; readonly adaptation?: Adapting; readonly health: number };

const capOn = ({ layer, adaptation, health }: Where) =>
  layer === 'health' ? hitCapOf(adaptation, health) : undefined;

type Tier = TierChance & {
  readonly total: number;
  readonly perType: ReadonlyMap<DamageType, number>;
};

const expected = (tiers: readonly Tier[]) =>
  tiers.reduce((sum, { chance, total }) => sum + chance * total, 0);

/**
 * Each crit tier at most the cap on its health, and the factor: what it leaves of the expected hit
 * (BIBLE §10). No cap: the tiers as they are, and no factor.
 */
export const hitCapped = <T extends Tier>(
  tiers: readonly T[],
  where: Where,
): { readonly tiers: readonly T[]; readonly factors: readonly Factor[] } => {
  const cap = capOn(where);
  if (cap === undefined) return { tiers, factors: [] };
  const left = tiers.map((tier) => {
    const share = tier.total > cap ? cap / tier.total : 1;
    const perType = new Map([...tier.perType].map(([type, damage]) => [type, damage * share]));
    return { ...tier, total: tier.total * share, perType };
  });
  const before = expected(tiers);
  return { tiers: left, factors: [factor('hitCap', before === 0 ? 1 : expected(left) / before)] };
};

/** A tick's cap: a tick is a damage instance of its own. */
export const tickHitCap = (where: Where, damage: number): readonly Factor[] => {
  const cap = capOn(where);
  if (cap === undefined) return [];
  return [factor('hitCap', damage > cap ? cap / damage : 1)];
};
