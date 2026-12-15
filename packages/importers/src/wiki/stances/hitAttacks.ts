import { z } from 'zod';

import { slugSchema } from '@abacus/data/schema/primitives';
import { stanceHitKindSchema } from '@abacus/data/schema/stance';
import type { Stance } from '@abacus/data/schema/stance';

/**
 * The weapon's own attack that every hit of one kind in a weapon's own combos is, which the wiki's
 * stance data doesn't name, with the reason (ABA-448): Verdilac's waves, Korumm's shockwave.
 */
export const hitAttackOverrideSchema = z.strictObject({
  stance: z.string().min(1),
  reason: z.string().min(1),
  kind: stanceHitKindSchema,
  attack: slugSchema,
});

export type HitAttackOverride = z.infer<typeof hitAttackOverrideSchema>;

type Combo = Stance['combos'][number];
type Swing = Combo['swings'][number];

const swingWith = (swing: Swing, { kind, attack }: HitAttackOverride): Swing => ({
  ...swing,
  hits: swing.hits.map((hit) => (hit.kind === kind ? { ...hit, attack } : hit)),
});

const comboWith = (combo: Combo, override: HitAttackOverride): Combo => ({
  ...combo,
  swings: combo.swings.map((swing) => swingWith(swing, override)),
});

/** A stance with the attacks its overrides name for its hits. */
export const withHitAttacks = (stance: Stance, overrides: readonly object[]): Stance =>
  overrides
    .filter((override): override is HitAttackOverride => 'attack' in override)
    .filter((override) => override.stance === stance.id)
    .reduce(
      (patched, override) => ({
        ...patched,
        combos: patched.combos.map((combo) => comboWith(combo, override)),
      }),
      stance,
    );
