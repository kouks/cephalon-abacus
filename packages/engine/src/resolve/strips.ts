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

/**
 * The armor after the strips the attack sees, kept whole as the game keeps it: rounded down once,
 * after them (T-48, T-54). It can go below the least of 200, never below 0.
 */
export const armorMet = (defence: Defence, read: Read): ArmorMet => {
  const { armor, uncappedArmor, armorRounding } = defence;
  const total = read.totals.get(STRIPS);
  if (total === undefined || total.contributions.length === 0) return { value: armor, strips: [] };
  const isCappedFirst = read.assumptions.armorCappedBeforeStrips;
  const from = strippedFrom(defence, read);
  const stripped = Math.max(toWhole(aggregate(total, from), armorRounding), 0);
  const value = isCappedFirst || uncappedArmor === undefined ? stripped : Math.min(stripped, armor);
  return { value, strips: total.contributions };
};
