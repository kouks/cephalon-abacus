import type { Library } from '@abacus/data/load/library';

import { auraBoostIn } from './auras';
import { collect, shardsIn } from './collect';
import type { Equipped } from './equip';
import { boostOf, setsWorn } from './sets';

/**
 * The modules' effects, with their sets' boosts, the auras' and the shards they count, then the sets'
 * bonuses × the pieces that count (BIBLE §13).
 */
export const moduleEffectsOf = (equipped: readonly Equipped[], { sets }: Library) => {
  const worn = setsWorn(equipped, sets);
  const shards = shardsIn(equipped.map(({ module }) => module));
  const auraBoostOf = auraBoostIn(equipped);
  return [
    ...equipped.flatMap(({ module, ...scale }) =>
      module.effects
        .filter(({ fromRank = 0 }) => scale.rank >= fromRank)
        .flatMap((effect) =>
          collect(module, [effect], {
            ...scale,
            boost: boostOf(module, worn) * auraBoostOf(module, effect),
            shards,
          }),
        ),
    ),
    ...worn.flatMap(({ set, count }) => collect(set, set.effects, { share: count, strength: 1 })),
  ];
};
