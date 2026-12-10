import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { EnemyPart } from '@abacus/data/schema/enemy';

import { formatMultiplier, formatStat } from '@/format/numbers';

import type { EnemyContext } from './enemyFields';
import { CLEM, CLEM_ARMORLESS } from './target';

const statWords = (value: number) => (value === 0 ? 'None' : formatStat(value));

/** "3x damage, and 2x crit damage on a crit": its multiplier, and its headcrit's where it has one. */
const headWords = ({ multiplier, headcrit = 1 }: EnemyPart) => {
  const damage = `${formatMultiplier(multiplier)} damage`;
  return headcrit === 1
    ? damage
    : `${damage}, and ${formatMultiplier(headcrit)} crit damage on a crit`;
};

/** Clem's stats at its base level, as the library has them; its armor's switch goes under armor. */
export const clemRows = ({ enemies }: Library, id: string) => {
  const clem = must(enemies.get(id), 'Clem is in the library');
  const head = clem.bodyParts.find((part) => part.id === 'head');
  return [
    { id: 'health', term: 'Base health', value: formatStat(clem.baseHealth) },
    { id: 'shields', term: 'Base shields', value: statWords(clem.baseShield) },
    { id: 'armor', term: 'Base armor', value: statWords(clem.baseArmor) },
    { id: 'head', term: 'Head', value: head === undefined ? 'None' : headWords(head) },
  ] as const;
};

/** Clem with its armor or without: the switch moves between the two, and nothing else changes. */
export const armorField = ({ scenario, onChange }: EnemyContext) => ({
  label: 'Armor',
  isLabelHidden: true,
  states: { on: 'On', off: 'Off' },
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
