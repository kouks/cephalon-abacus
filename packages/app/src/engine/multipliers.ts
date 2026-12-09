import type { Weapon } from '@abacus/data/schema/weapon';
import { comboMultiplierAt, sniperMultiplierAt } from '@abacus/engine';

import { formatMultiplier } from '@/format/numbers';

/** A melee combo as the game shows it, by the engine's rule: "47 hits · 3x". */
export const comboWords = (hits: number, weapon: Weapon) =>
  `${String(hits)} hits · ${formatMultiplier(comboMultiplierAt(hits, weapon.melee?.comboMost))}`;

/** A sniper combo as the game shows it while aiming, by the engine's rule: "15 hits · 2x". */
export const sniperWords = (hits: number, minHits: number) =>
  `${String(hits)} hits · ${formatMultiplier(sniperMultiplierAt(hits, minHits))}`;
