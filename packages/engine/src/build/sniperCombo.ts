import type { Scenario } from '@abacus/data/schema/scenario';

import type { Equipped } from './combo';
import { moddedOf } from './combo';

/** A sniper rifle's shot combo (BIBLE §4): where its counter is, and the weapon's inputs. */
export type SniperCombo = {
  /** The hits on the counter before a shot: the scenario's, while aiming. */
  readonly count: number;
  /** Hits before the first multiplier. */
  readonly minHits: number;
  /** Seconds without a hit before the counter drops by one: its combo duration, with mods. */
  readonly reset: number;
};

/**
 * 1.5x from `minHits` hits, and 0.5x more each time they triple (the wiki's Sniper Rifle page):
 * Vectis Prime's 5 hits are 1.5x, 15 are 2x, 45 are 2.5x. A hair keeps 15 ÷ 5 at a whole power of 3.
 */
export const sniperMultiplier = (count: number, minHits: number): number =>
  count < minHits ? 1 : 1.5 + 0.5 * Math.floor(Math.log(count / minHits) / Math.log(3) + 1e-9);

/**
 * A sniper rifle's combo, which builds and counts only while aiming (the wiki's Sniper Rifle page);
 * none for any other weapon, or from the hip. Combo duration adds to its reset: Harkonar Scope's
 * +12 s makes 2 s 14 s (the wiki's Harkonar Scope page).
 */
export const sniperComboOf = (
  { aiming = false, sniperCombo = 0 }: Scenario['build'],
  equipped: Equipped,
): SniperCombo | undefined => {
  const rules = equipped.weapon.sniperCombo;
  if (rules === undefined || aiming === false) return undefined;
  const reset = moddedOf(equipped)('combo.duration', rules.reset);
  return { count: sniperCombo, minHits: rules.minHits, reset };
};

/**
 * The multiplier of a shot's hits at the counter before it, which counts every pellet of the shot
 * (T-81: Vectis Prime's hit that took the counter from 4 to 5 was 1.5x, and with 2 pellets a shot
 * from 3, both were). A fractional multishot fires its whole part, or one more as likely as the
 * rest: Split Chamber's 1.9 is 2 pellets 90% of the time and 1 the rest. Each draw's pellets are at
 * its own multiplier, so the hits are at their average, weighed by pellets. shortcut: a Monte Carlo
 * fight weighs them too rather than drawing; revisit if one needs a shot's own draw.
 */
export const hitMultiplier = ({ count, minHits }: SniperCombo, pellets: number): number => {
  const whole = Math.floor(pellets);
  const more = pellets - whole;
  const drawn = (n: number, chance: number) => chance * n * sniperMultiplier(count + n, minHits);
  return more === 0
    ? sniperMultiplier(count + whole, minHits)
    : (drawn(whole, 1 - more) + drawn(whole + 1, more)) / pellets;
};

/** What a built attack carries of it: the multiplier its hits are at, with its own pellets. */
export const sniperOf = (
  sniper: SniperCombo | undefined,
  pellets: number,
): { readonly sniperCombo?: number } =>
  sniper === undefined ? {} : { sniperCombo: hitMultiplier(sniper, pellets) };
