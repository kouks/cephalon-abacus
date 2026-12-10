import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import { defined } from '@/ui/props';

import { CLEM, type TargetPicks } from './target';

/** Clem's level when picked, where it rarely dies (ABA-186). */
const CLEM_LEVEL = 9999;

/** What the dialog's columns show picked for the scenario's enemy: nothing for the neutral dummy. */
export const picksOf = ({ id }: Scenario['enemy'], { enemies }: Library): TargetPicks => {
  if (id === CLEM) return { kind: 'clem' };
  const enemy = enemies.get(id);
  return enemy === undefined ? {} : { kind: 'enemy', faction: enemy.faction, enemy: id };
};

/** The enemy the picks name, once they name one. */
export const pickedOf = ({ kind, enemy }: TargetPicks) => {
  if (kind === 'clem') return CLEM;
  return kind === 'enemy' ? enemy : undefined;
};

/** Clem's 9999; coming from Clem, the enemy's own base level; else the level the scenario had. */
const levelOf = (id: string, { enemy }: Scenario, { enemies }: Library) => {
  if (id === CLEM) return CLEM_LEVEL;
  return enemy.id === CLEM ? (enemies.get(id)?.baseLevel ?? enemy.level) : enemy.level;
};

/**
 * The scenario against another enemy. Its Steel Path, statuses and modifiers stay; what was the old
 * one's goes: its layers and parts as they were, its adaptations and DoTs, the faction it counted
 * as, and the part the head's share hit.
 */
export const withEnemy = (scenario: Scenario, id: string, library: Library): Scenario => {
  const { steelPath, modifiers, statuses } = scenario.enemy;
  const { head, body, missBy } = scenario.aim;
  return {
    ...scenario,
    enemy: {
      id,
      level: levelOf(id, scenario, library),
      steelPath,
      modifiers,
      ...defined({ statuses }),
    },
    aim: { head, body, ...defined({ missBy }) },
  };
};
