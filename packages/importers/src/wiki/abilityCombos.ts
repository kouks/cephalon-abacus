import type { Override } from './overrides';

/** The attacks a cast of each ability is, by its exalted weapon: Shattered Lash sweeps or thrusts. */
const CASTS: Readonly<Record<string, readonly string[]>> = {
  'landslide-fists': ['normal'],
  'shadow-clones': ['normal'], // Blade Storm's
  'shattered-lash': ['normal', 'arcing-damage'],
  whipclaw: ['normal'],
};

const CAST = { comboPoints: 20, flags: ['canHeadshot', 'canCrit', 'abilityCombo'] };

/**
 * The abilities with a combo counter (ABA-539), by their pages: a cast adds 20 points and is × the
 * multiplier, "up to 12x damage at 12x combo", without spending it. They "cannot perform ... heavy
 * attacks", and their `NO_SLIDE` says they don't slide, so the attacks the data module's totals
 * would give them are left out. The wiki has no stance for them.
 */
export const ABILITY_COMBOS: readonly Override[] = Object.entries(CASTS).flatMap(([id, casts]) =>
  [id, `${id}-prime`].map((weapon) => ({
    weapon,
    reason: 'Its ability has a combo counter, and no heavy or slide attack (its page, ABA-539).',
    attacks: Object.fromEntries(casts.map((cast) => [cast, CAST])),
    omitAttacks: ['heavy', 'slide'],
  })),
);
