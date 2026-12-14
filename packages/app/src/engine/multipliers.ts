import type { Weapon } from '@abacus/data/schema/weapon';
import { comboMultiplierAt, sniperMultiplierAt } from '@abacus/engine';

import { counted } from '@/format/attackWords';
import { formatMultiplier } from '@/format/numbers';

/** A melee counter at so many hits, and its multiplier by the engine's rule, to a most of 12x unless said: "47 hits · 3x". */
export const counterWords = (hits: number, most?: number) =>
  `${counted(hits, 'hit')} · ${formatMultiplier(comboMultiplierAt(hits, most))}`;

/** A melee combo as the game shows it: "47 hits · 3x". */
export const comboWords = (hits: number, weapon: Weapon) =>
  counterWords(hits, weapon.melee?.comboMost);

/** A sniper combo as the game shows it while aiming, by the engine's rule: "15 hits · 2x". */
export const sniperWords = (hits: number, minHits: number) =>
  `${String(hits)} hits · ${formatMultiplier(sniperMultiplierAt(hits, minHits))}`;

/** A melee combo's multiplier at so many hits, by the engine's rule. */
export const comboMultiplierOf = (hits: number, weapon: Weapon) =>
  comboMultiplierAt(hits, weapon.melee?.comboMost);
