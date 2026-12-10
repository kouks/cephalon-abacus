import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';

import { formatMultiplier, formatStat } from '@/format/numbers';

import type { EnemyContext } from './enemyFields';
import { CLEM } from './target';

/** Clem's stats as the library has them, in words: "1,000,000 at level 1, growing with it". */
export const clemRows = ({ enemies }: Library): readonly (readonly [string, string])[] => {
  const clem = must(enemies.get(CLEM), 'Clem is in the library');
  const head = clem.bodyParts.find(({ id }) => id === 'head');
  return [
    ['Health', `${formatStat(clem.baseHealth)} at level ${clem.baseLevel}, growing with it`],
    ['Shields', clem.baseShield === 0 ? 'None' : formatStat(clem.baseShield)],
    ['Armor', `${formatStat(clem.baseArmor)}, 90% less damage at most`],
    ['Head', head === undefined ? 'None' : `${formatMultiplier(head.multiplier)}, with headcrit`],
  ];
};

/** The faction Clem counts as, for faction mods and weaknesses: none, which is its own, or another. */
export const countsAsField = ({ scenario, library, onChange }: EnemyContext) => {
  const own = must(library.enemies.get(CLEM), 'Clem is in the library').faction;
  return {
    label: 'Counts as faction',
    description: 'For faction mods and weaknesses',
    options: [
      { id: own, label: 'None' },
      ...[...library.factions.values()]
        .filter(({ id }) => id !== own)
        .map(({ id, name }) => ({ id, label: name })),
    ],
    value: scenario.enemy.faction ?? own,
    onChange: (faction: string) => {
      onChange({ ...scenario, enemy: { ...scenario.enemy, faction } });
    },
  };
};
