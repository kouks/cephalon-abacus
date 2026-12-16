import type { ComboInput, StanceHit } from '@abacus/data/schema/stance';

import { PROC_STATUSES } from '../vocabulary';

/** The wiki's words for a stance's combos, by the input that does them (BIBLE §12). */
export const INPUTS: Readonly<Record<string, ComboInput>> = {
  Neutral: 'neutral',
  Forward: 'forward',
  Block: 'block',
  'Forward Block': 'forward-block',
};

/**
 * A class's combos that aren't a stance's: its heavy, heavy slam, slide and slam attacks, which are the
 * weapon's own, and its aerial, wall and finisher attacks, which a fight doesn't do.
 */
export const NOT_COMBOS: readonly string[] = [
  'Heavy',
  'Heavy Slam',
  'Slide',
  'Slam',
  'Aerial',
  'Wall',
  'Finisher',
];

/** How a hit lands, from the wiki's Types: a sweep, or a hit with none, is a plain swing. */
export const KINDS: Readonly<Record<string, StanceHit['kind'] | null>> = {
  '': null,
  Sweep: null,
  Slam: 'slam',
  '360': 'spin',
  Ranged: 'ranged',
  Thrust: 'thrust',
};

/** What a hit multiplies a physical type by, besides its multiplier. */
export const PHYSICAL = {
  ImpactMultiplier: 'impact',
  PunctureMultiplier: 'puncture',
  SlashMultiplier: 'slash',
} as const;

/**
 * The statuses a hit forces, by the wiki's names for them, as ids in statuses.json: a damage type's
 * name is its status.
 */
export const PROCS: Readonly<Record<string, string>> = {
  ...PROC_STATUSES,
  Bleed: 'bleed',
  Knockback: 'knockback',
  'Tesla Chain': 'tesla-chain',
  Weakened: 'weakened',
  Puncture: 'weakened',
  Slash: 'bleed',
};
