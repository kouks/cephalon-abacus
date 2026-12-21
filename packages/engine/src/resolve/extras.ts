import type { BuiltAttack } from '@/build/buildAttack';

import type { Landing } from './chain';
import type { TierDealt } from './dealtOnLayers';
import { dealtOnLayers } from './dealtOnLayers';
import type { Defence } from './defence';
import { extraAttackOf } from './extraAttack';
import { extraTraceOf, landingOf, procsOf, weaponHitOf, yellowShareOf } from './extraHit';
import { spawnsOf } from './hookHits';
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
 * The extra hits a hit makes, in the closed form: each on the enemy as it is (BIBLE §13), one that
 * only a yellow crit makes as likely as the hit is one and then its own chance, and one for each proc
 * of its status as many as the hit inflicts.
 */
export const extrasOf = (built: BuiltAttack, { hit, at, defence }: Made): readonly Extra[] => {
  const weaponHit = weaponHitOf(hit.trace.factors);
  const made = spawnsOf(built, hit).filter(
    ({ onProc }) => onProc === undefined || procsOf(hit, onProc) > 0,
  );
  return made.map((spawn) => {
    const extra = extraAttackOf(built, spawn, weaponHit);
    const landing = landingOf(spawn, at);
    const resolved = resolveHit(extra, { ...landing, defence });
    const trace = { ...resolved.trace, ...extraTraceOf(spawn, hit.trace.factors) };
    const dealt = defence === undefined ? [] : dealtOnLayers(extra, landing, defence);
    const { onCrit, onProc, chance = 1 } = spawn;
    const count =
      onProc !== undefined
        ? procsOf(hit, onProc)
        : onCrit === undefined
          ? chance
          : yellowShareOf(hit) * onCrit;
    return { hit: { ...resolved, trace }, count, dealt };
  });
};
