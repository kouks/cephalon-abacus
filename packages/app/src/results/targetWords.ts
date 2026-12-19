import type { Library } from '@abacus/data/load/library';
import type { Group } from '@abacus/data/schema/group';
import type { Scenario } from '@abacus/data/schema/scenario';

import { capitalised } from '@/format/attackWords';
import { wordsOf } from '@/format/names';
import { formatStat } from '@/format/numbers';
import { formationName } from '@/target/formations';

/** Its name, after the faction it counts as where that isn't its own: "Grineer Clem" (ABA-318). */
const enemyName = ({ id, faction }: Scenario['enemy'], library: Library) => {
  const data = library.enemies.get(id);
  const name = data?.name ?? wordsOf(id);
  if (faction === undefined || faction === data?.faction) return name;
  return `${library.factions.get(faction)?.name ?? wordsOf(faction)} ${name}`;
};

/** "1 enemy", "18 enemies". */
export const enemiesOf = (count: number) => (count === 1 ? '1 enemy' : `${String(count)} enemies`);

/** "18 enemies", "Hallway": a battle group that a case placed has no formation to name. */
const groupWords = (group: Group) =>
  'placed' in group
    ? [enemiesOf(group.placed.length)]
    : [enemiesOf(group.count), formationName(group.formation)];

/** The target in words: "Lancer · level 165 · Steel Path", "18 enemies · Hallway · level 165". */
export const targetWords = ({ enemy, group }: Scenario, library: Library) =>
  [
    ...(group === undefined ? [enemyName(enemy, library)] : groupWords(group)),
    `level ${formatStat(enemy.level)}`,
    ...(enemy.steelPath ? ['Steel Path'] : []),
  ].join(' · ');

/** What is on the enemy as the fight starts, in words: "Virus 10", "Shields broken". */
export const enemyStateWords = (
  { statuses = {}, broken = [] }: Scenario['enemy'],
  statusName: (id: string) => string,
): readonly string[] => [
  ...Object.entries(statuses).map(([id, stacks]) => `${statusName(id)} ${formatStat(stacks)}`),
  ...broken.map((layer) => `${capitalised(layer)} broken`),
];
