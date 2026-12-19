import { must } from '@abacus/data/assert';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { Layer } from '@abacus/data/schema/damageTypeRule';
import { LAYERS } from '@abacus/data/schema/damageTypeRule';

import type { BuiltAttack } from '@/build/buildAttack';

import type { Applied } from './applyHit';
import { applyHit, isMet } from './applyHit';
import type { TierChance } from './crit/critTiers';
import type { Defence } from './defence';
import { partLeftOf } from './parts';
import type { HitResult } from './resolveHit';
import { hitTiers } from './resolveHit';

/** What a hit of one crit tier shows and applies on the enemy as it is (BIBLE §15). */
export type TierDealt = TierChance & Applied;

type At = Omit<Parameters<typeof hitTiers>[1], 'defence'>;

/** A layer the hit doesn't meet: `applyHit` never reads it. */
const UNMET: ReadonlyMap<DamageType, number> = new Map();

/** As much of each type's damage as of a hit that lands. */
const partOf = (hit: ReadonlyMap<DamageType, number>, share: number) =>
  share === 1 ? hit : new Map([...hit].map(([type, damage]) => [type, damage * share]));

/** The hit of each crit tier on each layer it meets, as if it met that layer alone. */
const tiersOnLayers = (built: BuiltAttack, at: At, defence: Defence) =>
  new Map<Layer, HitResult['tiers']>(
    LAYERS.filter((layer) =>
      isMet(layer, defence.left[layer], { isGated: defence.gated === true }),
    ).map((layer) => [
      layer,
      hitTiers(built, { ...at, defence: { ...defence, layer, gated: false } }),
    ]),
  );

/**
 * One hit of each crit tier on the enemy's layers in order, from what it has left: the number each
 * layer shows, what it loses, and what is left after. Each layer it meets is resolved for its damage
 * alone, and a layer it doesn't meet not at all (ABA-498). A hit that lands only as a share of one, in
 * expected value, leaves what that share of it does (BIBLE §18).
 */
export const dealtOnLayers = (
  built: BuiltAttack,
  at: At,
  defence: Defence,
): readonly TierDealt[] => {
  const { landed = 1 } = at;
  const byLayer = tiersOnLayers(built, at, defence);
  const hitOf = (layer: Layer, index: number) => {
    const tiers = byLayer.get(layer);
    return tiers === undefined
      ? UNMET
      : must(tiers[index], 'Every layer has the same tiers').perType;
  };
  const options = {
    isWeakPoint: at.part.bodyParts.includes('weakPoint'),
    isShownInOwnTerms: built.assumptions.breakShownInOwnTerms,
    isGated: defence.gated === true,
    partLeft: partLeftOf(defence.parts, at.part.id),
  };
  const applied = (index: number, share: number) => {
    const on = (layer: Layer) => partOf(hitOf(layer, index), share);
    const hit = { overguard: on('overguard'), shield: on('shield'), health: on('health') };
    return applyHit(defence.left, hit, options);
  };
  return must(byLayer.get('health'), 'Health is always met').map(
    ({ tier, chance, boost }, index) => ({
      tier,
      chance,
      ...(boost === undefined ? {} : { boost }),
      ...applied(index, 1),
      ...(landed === 1 ? {} : { left: applied(index, landed).left }),
    }),
  );
};
