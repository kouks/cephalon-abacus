import { carriedBy } from '@abacus/data/load/carries';
import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import { withScenario } from '@/combat/combat';
import { defined } from '@/ui/props';

import { distanceAfter } from './distance';
import { formedIn, withStartingGroup } from './group';
import { CLEM_ARMORLESS, isClem, type TargetPicks } from './target';

/** Clem's level when picked, where it rarely dies (ABA-186). */
const CLEM_LEVEL = 9999;

/** What the dialog's columns show picked for the scenario's target: nothing for the neutral dummy. */
export const picksOf = (scenario: Scenario, { enemies }: Library): TargetPicks => {
  if (formedIn(scenario) !== undefined) return { kind: 'group' };
  const { id } = scenario.enemy;
  if (isClem(id)) return { kind: 'clem' };
  const enemy = enemies.get(id);
  return enemy === undefined ? {} : { kind: 'enemy', faction: enemy.faction, enemy: id };
};

/** The enemy the picks name, once they name one: Clem comes without its armor (ABA-248). */
export const pickedOf = ({ kind, enemy }: TargetPicks) => {
  if (kind === 'clem') return CLEM_ARMORLESS;
  return kind === 'enemy' ? enemy : undefined;
};

/** Clem's 9999; coming from Clem, the enemy's own base level; else the level the scenario had. */
const levelOf = (id: string, { enemy }: Scenario, { enemies }: Library) => {
  if (isClem(id)) return CLEM_LEVEL;
  return isClem(enemy.id) ? (enemies.get(id)?.baseLevel ?? enemy.level) : enemy.level;
};

/** As the level: Clem comes on Steel Path, and an enemy coming from Clem off it (ABA-248). */
const steelPathOf = (id: string, { enemy }: Scenario) => {
  if (isClem(id) === isClem(enemy.id)) return enemy.steelPath;
  return isClem(id);
};

/**
 * The scenario against another enemy. Its statuses and the modifiers it can carry stay, and its
 * Steel Path but to or from Clem; what was the old one's goes: its layers and parts as they were,
 * its adaptations and DoTs, the faction it counted as, the part the head's share hit, and a battle group.
 */
export const withEnemy = (scenario: Scenario, id: string, library: Library): Scenario => {
  const { statuses } = scenario.enemy;
  const modifiers = carriedBy({ id, modifiers: scenario.enemy.modifiers }, library);
  const { head, body, missBy } = scenario.aim;
  return withScenario(scenario, {
    group: undefined,
    enemy: {
      id,
      level: levelOf(id, scenario, library),
      steelPath: steelPathOf(id, scenario),
      modifiers,
      ...defined({ statuses }),
    },
    aim: { head, body, ...defined({ missBy }) },
  });
};

/** The draft against what the picks name, as far off as it was. */
const againstPicked = (draft: Scenario, picks: TargetPicks, library: Library): Scenario => {
  if (picks.kind === 'group') return withStartingGroup(draft, library);
  const id = pickedOf(picks);
  if (id === undefined) return draft;
  const isSame = id === draft.enemy.id || (isClem(id) && isClem(draft.enemy.id));
  return isSame && draft.group === undefined ? draft : withEnemy(draft, id, library);
};

/**
 * The draft against the enemy the picks name, once they name another, or a battle group, which a
 * melee weapon starts nearer to (`distance.ts`): Clem again keeps its armor.
 */
export const withPicked = (draft: Scenario, picks: TargetPicks, library: Library): Scenario => {
  const next = againstPicked(draft, picks, library);
  const weapon = library.weapons.get(draft.build.weaponId);
  return next === draft
    ? draft
    : { ...next, distance: distanceAfter([draft, weapon], [next, weapon]) };
};
