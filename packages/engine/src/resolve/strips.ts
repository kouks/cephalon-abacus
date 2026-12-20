import { aggregate } from '@/build/aggregate';
import { toWhole } from '@/enemy/whole';
import type { BuiltAttack } from '@/build/buildAttack';
import type { Contribution } from '@/build/types';

import type { Defence } from './defence';

/**
 * Strips on the enemy's armor (BIBLE §10): shares of the most (STACKING_MULTIPLY) add up, shares of
 * what is left (MULTIPLY: Heat, Corrosive) multiply, and flat ones (ADD) come last.
 */
export const STRIPS = 'enemy.armor';

/** What the build takes off the enemy's shield capacity: Shield Disruption (BIBLE §10). */
export const SHIELD_CAPACITY = 'enemy.shield-capacity';

/** Base armor a hit takes off for good: Shattering Impact's (its page, ABA-507). */
export const SHATTER = 'armor.shatter';

/** Base armor any damage takes off so, a status's tick too: Amalgam Argonak Metal Auger's (ABA-541). */
export const WEAR = 'armor.wear';

/** The armor a hit meets, and the strips that took it down. */
export type ArmorMet = { readonly value: number; readonly strips: readonly Contribution[] };

type Read = Pick<BuiltAttack, 'totals' | 'assumptions'>;

/**
 * The armor strips work from: with its fraction (T-54), and within the cap of 2,700, unless the
 * assumptions armorStrippedWithFraction and armorCappedBeforeStrips say otherwise (T-6).
 */
const strippedFrom = (defence: Defence, { assumptions }: Read): number => {
  const { armor, uncappedArmor, armorWithFraction } = defence;
  const within = assumptions.armorStrippedWithFraction ? (armorWithFraction ?? armor) : armor;
  return assumptions.armorCappedBeforeStrips ? within : (uncappedArmor ?? within);
};

const isShattered = ({ shattered = 0, baseArmor = 0 }: Defence) => shattered > 0 && baseArmor > 0;

/**
 * Armor with base armor taken off for good: as armor scales from its base, the same hits strip it at
 * any level, and it comes before the strips (Shattering Impact's page). Base first, so 30 less 24
 * leaves 6 and not a hair under.
 */
const shatteredFrom = (armor: number, defence: Defence): number => {
  const { shattered = 0, baseArmor = 0 } = defence;
  return isShattered(defence) ? Math.max(0, ((baseArmor - shattered) * armor) / baseArmor) : armor;
};

/** The modules that take base armor off, which the trace names among the strips. */
const shatterers = ({ totals }: Read) =>
  [SHATTER, WEAR].flatMap((bucket) => totals.get(bucket)?.contributions ?? []);

/** The armor after base armor taken off and the strips, whole, never below 0. */
const strippedTo = (defence: Defence, read: Read): number => {
  const total = read.totals.get(STRIPS);
  const from = shatteredFrom(strippedFrom(defence, read), defence);
  const stripped = total === undefined ? from : aggregate(total, from);
  return Math.max(toWhole(stripped, defence.armorRounding), 0);
};

/**
 * The armor after the strips the attack sees, kept whole as the game keeps it: rounded down once,
 * after them (T-48, T-54). It can go below the least of 200, never below 0.
 */
export const armorMet = (defence: Defence, read: Read): ArmorMet => {
  const { armor, uncappedArmor } = defence;
  const shattered = isShattered(defence);
  const own = read.totals.get(STRIPS)?.contributions ?? [];
  const strips = [...own, ...(shattered ? shatterers(read) : [])];
  if (strips.length === 0 && !shattered) return { value: armor, strips };
  const stripped = strippedTo(defence, read);
  const isCappedFirst = read.assumptions.armorCappedBeforeStrips;
  const value = isCappedFirst || uncappedArmor === undefined ? stripped : Math.min(stripped, armor);
  return { value, strips };
};
