import type { DamageType } from '@abacus/data/schema/damageType';

import { SHIELD_GATE } from '@/resolve/applyHit';
import type { Defence } from '@/resolve/defence';
import type { Factor } from '@/trace/hitTrace';

import { factor } from './factor';
import type { Met } from './layerFactors';

/** 5% for a type that damages shields while their gate's window is open, unless it passes it. */
const gateOf = (type: DamageType, defence: Defence | undefined, isPassed: boolean) => {
  if (defence?.gated !== true || isPassed) return 1;
  return defence.rules.get(type)?.layers.shield === undefined ? 1 : SHIELD_GATE;
};

/**
 * The shield gate on a hit in its window, per type (BIBLE §10, T-49): the shields broke under 0.1 s
 * ago, so a type that damages them reaches health at 5%, unless the hit passes the gate, as one on a
 * weak point does. Types that skip shields, as Toxin does, go on in full. Outside the window, 1.
 */
export const gateFactors = (
  types: Iterable<DamageType>,
  met: Met | undefined,
  isPassed: boolean,
): readonly Factor[] =>
  [...types].map((type) => ({ ...factor('gate', gateOf(type, met?.defence, isPassed)), type }));
