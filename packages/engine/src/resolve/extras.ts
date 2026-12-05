import type { BuiltAttack } from '@/build/buildAttack';

import type { Landing } from './chain';
import type { TierDealt } from './dealtOnLayers';
import { dealtOnLayers } from './dealtOnLayers';
import type { Defence } from './defence';
import { critShareOf, extraAttackOf, landingOf, weaponHitOf } from './extraHit';
import type { HitResult } from './resolveHit';
import { resolveHit } from './resolveHit';

/**
 * An extra hit, how many of it a hit makes (1, or a crit's chance of one), and what each of its crit
 * tiers shows and applies on the enemy's layers.
 */
export type Extra = {
  readonly hit: HitResult;
  readonly count: number;
  readonly dealt: readonly TierDealt[];
};

type Made = {
  readonly hit: HitResult;
  readonly at: Landing;
  readonly defence?: Defence | undefined;
};

/**
 * The extra hits a hit makes, in the closed form: each on the enemy as it is (BIBLE §13), and one
 * that only a crit makes as likely as the hit crits and then its own chance.
 */
export const extrasOf = (built: BuiltAttack, { hit, at, defence }: Made): readonly Extra[] => {
  const weaponHit = weaponHitOf(hit.trace.factors);
  return built.spawns.map((spawn) => {
    const extra = extraAttackOf(built, spawn, weaponHit);
    const landing = landingOf(spawn, at);
    const resolved = resolveHit(extra, { ...landing, defence });
    const trace = { ...resolved.trace, extraOf: spawn.source };
    const dealt = defence === undefined ? [] : dealtOnLayers(extra, landing, defence);
    const { onCrit } = spawn;
    const count = onCrit === undefined ? 1 : critShareOf(hit) * onCrit;
    return { hit: { ...resolved, trace }, count, dealt };
  });
};
