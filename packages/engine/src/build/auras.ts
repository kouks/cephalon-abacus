import type { Effect } from '@abacus/data/schema/effect';
import type { Module } from '@abacus/data/schema/module';

import type { Equipped } from './equip';

/**
 * What an effect is multiplied by besides its rank (Coaction Drift's page): an aura's by 1 + its
 * strength, and again by 1 + its effectiveness where it helps the player, so +15% of each is
 * × 1.3225, and × 1.15 on what it takes off enemies. What it costs the player stays (Melee Guidance).
 */
export const auraBoostIn = (equipped: readonly Equipped[]) => {
  const raised = (by: 'strength' | 'effectiveness') =>
    equipped.reduce((sum, { module, share }) => sum + (module.auras?.[by] ?? 0) * share, 1);
  return ({ kind }: Module, { bucket, value }: Effect): number => {
    if (kind !== 'aura') return 1;
    if (bucket.startsWith('enemy.')) return raised('strength');
    const amount = typeof value === 'object' ? value.value : value;
    return amount < 0 ? 1 : raised('strength') * raised('effectiveness');
  };
};
