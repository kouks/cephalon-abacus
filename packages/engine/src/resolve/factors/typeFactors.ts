import type { DamageType } from '@abacus/data/schema/damageType';

import type { Composition } from '@/build/composition/composeDamage';
import type { Target } from '@/resolve/target';
import type { Factor } from '@/trace/hitTrace';

import { effectsOf, factor } from './factor';
import type { Met } from './layerFactors';

/** Q_t, in two factors: the modded base, and each type's quantized share of it (BIBLE §6). */
export const damageFactors = ({ moddedBase, types }: Composition): readonly Factor[] => [
  factor('base', moddedBase.value, effectsOf(moddedBase.totals)),
  ...[...types].map(([type, { quantized, effects }]) => ({
    ...factor('share', quantized, effects),
    type,
  })),
];

/**
 * V: what the target's faction is weak to or resists (BIBLE §10), but not on Overguard, which "is
 * neutral to all damage types" but Void (the wiki's Overguard page; T-16: Slash × 1 on an Infested
 * Charger Eximus's). Void's × 1.5 there is its layer factor.
 */
export const vulnerabilityFactors = (
  types: Iterable<DamageType>,
  { faction }: Target,
  met: Met | undefined,
): readonly Factor[] =>
  [...types].map((type) => {
    const neutral = met?.defence.layer === 'overguard';
    return { ...factor('vulnerability', neutral ? 1 : (faction?.damageProfile[type] ?? 1)), type };
  });
