import type { Attack } from '@abacus/data/schema/attack';

import type { LuaTable } from './lua';
import type { Notes } from './read';
import { field, numberAt, stringAt } from './read';

/** What an attack's mapping needs from its weapon. */
export type AttackContext = {
  readonly notes: Notes;
  /** The weapon's trigger, which an attack without its own has, or a part of (`triggerOf`). */
  readonly trigger: string | undefined;
  /** The wiki gives it no magazine: an exalted gun that spends energy or shields, or the Grimoire. */
  readonly noMagazine?: boolean;
  /** Shots to its full fire rate, where it spools up. */
  readonly spool: number | undefined;
  /** What follows its charged shots, which the wiki's data doesn't say (`afterChargeOf`). */
  readonly afterCharge: Attack['afterCharge'] | undefined;
  /** The status each damage type procs, by the type's id. */
  readonly procs: ReadonlyMap<string, string>;
  /** The weapon's attacks, to find those this one sets off. */
  readonly siblings: readonly LuaTable[];
};

/** The attack that sets this one off, if any. */
const parentOf = (attack: LuaTable, siblings: readonly LuaTable[]) => {
  const index = numberAt(attack, 'AttackParentIndex');
  if (index === undefined) return undefined;
  return siblings.find((each) => numberAt(each, 'AttackIndex') === index);
};

/**
 * An attack's trigger in the wiki's words: its own, else its parent's, else its weapon's (ABA-438).
 * Where the weapon's has a part per firing mode ("Auto / Charge"), an attack has the part at its
 * `AttackIndex`; one past the last parts keeps the whole, a note (ABA-319).
 */
export const triggerOf = (attack: LuaTable, weapon: AttackContext): string | undefined => {
  const own = stringAt(attack, 'Trigger');
  const parent = parentOf(attack, weapon.siblings);
  if (own !== undefined) return own;
  if (parent !== undefined) return triggerOf(parent, weapon);
  const parts = (weapon.trigger ?? '').split(' / ');
  if (parts.length < 2) return weapon.trigger;
  return parts[(numberAt(attack, 'AttackIndex') ?? 0) - 1] ?? weapon.trigger;
};

/**
 * A timing of its own, or else its parent's, or theirs: an explosion goes off with the shot that sets
 * it off, and so do the bomblets it scatters (Phantasma's, ABA-441).
 */
const timeAt = (attack: LuaTable, key: string, context: AttackContext): number | undefined => {
  const parent = parentOf(attack, context.siblings);
  return numberAt(attack, key) ?? (parent === undefined ? undefined : timeAt(parent, key, context));
};

/** A burst's shots: a Mag Burst's are the whole magazine (the wiki's Trigger Type page, ABA-438). */
const burstCountOf = (attack: LuaTable, context: AttackContext) =>
  triggerOf(attack, context) === 'Mag Burst' ? 'magazine' : timeAt(attack, 'BurstCount', context);

/**
 * The hits of an explosion that lingers: one a `FireRate` for its `EffectDuration`, the first as it
 * goes off (the Torid's cloud, ABA-466). None on any other attack.
 */
const repeatsOf = (attack: LuaTable) => {
  const [lasts, rate] = [numberAt(attack, 'EffectDuration'), numberAt(attack, 'FireRate')];
  if (stringAt(attack, 'ShotType') !== 'AoE' || lasts === undefined || !rate) return {};
  return { repeats: { count: lasts * rate, every: 1 / rate } };
};

export const timingOf = (
  attack: LuaTable,
  trigger: string | undefined,
  context: AttackContext,
) => ({
  ...field('chargeTime', timeAt(attack, 'ChargeTime', context)),
  ...(trigger === 'charge' ? field('afterCharge', context.afterCharge) : {}),
  ...field('burstCount', burstCountOf(attack, context)),
  ...field('burstDelay', timeAt(attack, 'BurstDelay', context)),
  ...field('explosionDelay', numberAt(attack, 'ExplosionDelay')),
  ...repeatsOf(attack),
  ...(trigger === 'autoSpool' ? { spool: { shotsToMax: context.spool } } : {}),
});
