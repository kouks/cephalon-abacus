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

/**
 * One hit of each crit tier on the enemy's layers in order, from what it has left: the number each
 * layer shows, what it loses, and what is left after. Each layer it meets is resolved for its damage
 * alone, and a layer it doesn't meet not at all (ABA-498).
 */
export const dealtOnLayers = (
  built: BuiltAttack,
  at: At,
  defence: Defence,
): readonly TierDealt[] => {
  const isGated = defence.gated === true;
  const byLayer = new Map<Layer, HitResult['tiers']>(
    LAYERS.filter((layer) => isMet(layer, defence.left[layer], { isGated })).map((layer) => [
      layer,
      hitTiers(built, { ...at, defence: { ...defence, layer, gated: false } }),
    ]),
  );
  const tierOf = (layer: Layer, index: number) => {
    const tiers = byLayer.get(layer);
    return tiers === undefined
      ? UNMET
      : must(tiers[index], 'Every layer has the same tiers').perType;
  };
  const isWeakPoint = at.part.bodyParts.includes('weakPoint');
  const isShownInOwnTerms = built.assumptions.breakShownInOwnTerms;
  const tiers = must(byLayer.get('health'), 'Health is always met');
  return tiers.map(({ tier, chance, boost }, index) => ({
    tier,
    chance,
    ...(boost === undefined ? {} : { boost }),
    ...applyHit(
      defence.left,
      {
        overguard: tierOf('overguard', index),
        shield: tierOf('shield', index),
        health: tierOf('health', index),
      },
      { isWeakPoint, isShownInOwnTerms, isGated, partLeft: partLeftOf(defence.parts, at.part.id) },
    ),
  }));
};
