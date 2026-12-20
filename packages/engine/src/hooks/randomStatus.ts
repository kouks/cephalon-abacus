import type { AddedProcs, ProcContext } from './registry';

/** What a random status is picked among, each as likely: those of every damage type but Void and Tau. */
export const RANDOM_AMONG = [
  'knockback',
  'weakened',
  'bleed',
  'ignite',
  'freeze',
  'tesla-chain',
  'poison',
  'detonate',
  'corrosion',
  'gas-cloud',
  'disrupt',
  'confusion',
  'virus',
];

/** The combo multiplier Amanata Pressure comes at (its wiki page). */
const FROM_COMBO = 8;

/** Amanata Pressure (its page, ABA-526): a heavy attack or slam at 8x combo adds one at random. */
export const amanataPressure = ({ combo = 1, attackTags }: ProcContext): readonly AddedProcs[] =>
  attackTags.has('heavy') && combo >= FROM_COMBO ? [{ among: RANDOM_AMONG, count: 1 }] : [];

/** Melee Scourge's chance on a hit, and the combo multiplier that ends it (its wiki page). */
const SCOURGE = { chance: 0.15, belowCombo: 6 };

/**
 * Melee Scourge (its page, ABA-526): a melee hit has a 15% chance of 2 random statuses, and one more a
 * rank, 7 in all, while the combo is below 6x: its text says 5x, but the page found 5x to work.
 * shortcut: the hit's extra hits give none, where the page found Xata's Whisper's to.
 */
export const meleeScourge = ({ combo = 1, share }: ProcContext): readonly AddedProcs[] =>
  combo < SCOURGE.belowCombo
    ? [{ among: RANDOM_AMONG, count: SCOURGE.chance, each: 1 + 6 * share }]
    : [];
