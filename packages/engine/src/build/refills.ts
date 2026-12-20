import type { Attack } from '@abacus/data/schema/attack';

import type { Equipped } from './equip';
import type { Loadout } from './loadout';
import { castersOf } from './reloadByCast';
import { attackTagsOf } from './selectEffects';
import { isLetIn } from './spawns';
import type { Collected } from './types';

/**
 * What the equipped modules do about reloads: those cast in place of one (ABA-388), and what puts
 * rounds back in the magazine without one (BIBLE §14, ABA-559).
 */
export const reloadsOf = (
  equipped: readonly Equipped[],
): Pick<Collected, 'reloadCasters' | 'refills'> => ({
  reloadCasters: castersOf(equipped),
  refills: equipped.flatMap(({ module: { id, name, refills = [] }, share: atRank }) =>
    refills.map((refill) => ({
      ...refill,
      ...(refill.share === undefined ? {} : { share: refill.share * atRank }),
      source: { id, name },
    })),
  ),
});

/** The refills an attack's triggers give, of those the modules bring. */
export const refillsFor = ({ weapon, collected }: Loadout, attack: Attack) =>
  collected.refills.filter(({ filter = {} }) => isLetIn(filter, attackTagsOf(weapon, attack)));
