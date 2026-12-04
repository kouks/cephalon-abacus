import type { BuiltAttack } from '@/build/buildAttack';

import type { Landing } from './chain';
import type { TierDealt } from './dealtOnLayers';
import { dealtOnLayers } from './dealtOnLayers';
import type { Defence } from './defence';
import { extraAttackOf, extraLanding, weaponHitOf } from './extraHit';
import type { HitResult } from './resolveHit';
import { resolveHit } from './resolveHit';

/** An extra hit, and what each of its crit tiers shows and applies on the enemy's layers. */
export type Extra = { readonly hit: HitResult; readonly dealt: readonly TierDealt[] };

type Made = {
  readonly hit: HitResult;
  readonly at: Pick<Landing, 'target' | 'part'>;
  readonly defence?: Defence | undefined;
};

/** The extra hits a hit makes, in the closed form: each on the enemy as it is (BIBLE §13). */
export const extrasOf = (built: BuiltAttack, { hit, at, defence }: Made): readonly Extra[] => {
  const weaponHit = weaponHitOf(hit.trace.factors);
  const landing = extraLanding(at);
  return built.spawns.map((spawn) => {
    const extra = extraAttackOf(built, spawn, weaponHit);
    const resolved = resolveHit(extra, { ...landing, defence });
    const trace = { ...resolved.trace, extraOf: spawn.source };
    const dealt = defence === undefined ? [] : dealtOnLayers(extra, landing, defence);
    return { hit: { ...resolved, trace }, dealt };
  });
};
