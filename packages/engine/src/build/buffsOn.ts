import type { Weapon } from '@abacus/data/schema/weapon';

import type { Equipped } from './equip';
import type { Buff, CollectedSpawn } from './types';

/** What a buff gives but its extra hits. Blood Forge gives none: casting it loads a magazine. */
const givesMore = ({ module: { effects, forcedProcs = [], hooks = [], converts } }: Equipped) =>
  effects.length + forcedProcs.length + hooks.length > 0 || converts !== undefined;

/** The equipped buffs that give the weapon something, and those that end at its first reload. */
export const buffsOn = (
  equipped: readonly Equipped[],
  spawns: readonly CollectedSpawn[],
  { ammo }: Pick<Weapon, 'ammo'>,
): readonly Buff[] =>
  equipped
    .filter(({ module }) => module.kind === 'buff')
    .flatMap((each): readonly Buff[] => {
      const { id, name } = each.module;
      const own = spawns.filter(
        ({ source, notOnBatteries }) =>
          source.id === id && !(notOnBatteries === true && ammo?.reloadStyle === 'battery'),
      );
      const more = givesMore(each);
      if (!more && own.length === 0) return [];
      const ends = !more && own.every(({ clearedByReload }) => clearedByReload === true);
      return [{ id, name, ...(ends ? { untilReload: true } : {}) }];
    });
