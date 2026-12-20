import type { Equipped } from './equip';
import { castersOf } from './reloadByCast';
import type { Collected } from './types';

/**
 * What the equipped modules do about reloads: those cast in place of one (ABA-388), and what puts
 * rounds back in the magazine without one (BIBLE §14, ABA-559).
 */
export const reloadsOf = (
  equipped: readonly Equipped[],
): Pick<Collected, 'reloadCasters' | 'refills'> => ({
  reloadCasters: castersOf(equipped),
  refills: equipped.flatMap(({ module: { id, name, refills = [] } }) =>
    refills.map((refill) => ({ ...refill, source: { id, name } })),
  ),
});
