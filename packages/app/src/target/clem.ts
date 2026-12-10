import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';

import { formatMultiplier, formatStat } from '@/format/numbers';

import type { EnemyContext } from './enemyFields';
import { CLEM, CLEM_ARMORLESS } from './target';

/** Its armor in words: what counts of it, which is all of it, at the game's cap (ABA-248). */
const armorWords = (armor: number) =>
  armor === 0 ? 'None' : `${formatStat(armor)} at any level, the game's cap: 90% less damage`;

/** Clem's stats as the library has them, in words: "1,000,000 at level 1, growing with it". */
export const clemRows = (
  { enemies }: Library,
  id: string,
): readonly (readonly [string, string])[] => {
  const clem = must(enemies.get(id), 'Clem is in the library');
  const head = clem.bodyParts.find((part) => part.id === 'head');
  return [
    ['Health', `${formatStat(clem.baseHealth)} at level ${clem.baseLevel}, growing with it`],
    ['Shields', clem.baseShield === 0 ? 'None' : formatStat(clem.baseShield)],
    ['Armor', armorWords(clem.baseArmor)],
    ['Head', head === undefined ? 'None' : `${formatMultiplier(head.multiplier)}, with headcrit`],
  ];
};

/** Clem with its armor or without: the switch moves between the two, and nothing else changes. */
export const armorField = ({ scenario, onChange }: EnemyContext) => ({
  label: 'Armor',
  description: 'Off: raw damage, as if it were all stripped',
  isSelected: scenario.enemy.id !== CLEM_ARMORLESS,
  onChange: (isArmored: boolean) => {
    const id = isArmored ? CLEM : CLEM_ARMORLESS;
    onChange({ ...scenario, enemy: { ...scenario.enemy, id } });
  },
});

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
