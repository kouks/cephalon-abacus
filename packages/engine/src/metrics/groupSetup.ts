import { must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';

import { makeLoadout } from '@/build/loadout';
import type { Member } from '@/group/layout';
import { layoutOf } from '@/group/layout';
import { standingFor } from '@/group/standing';
import type { Setup } from '@/timeline/fighting';
import { foeOf } from '@/timeline/foes';

import type { Setting } from './fightSetup';
import { setupOf } from './fightSetup';

/** Seconds from a kill to the next shot, where the scenario's group doesn't say (BIBLE §18). */
export const RETARGET = 0.5;

/**
 * The scenario against one kind of its group: at its level, Steel Path, statuses and modifiers, of
 * which each kind has what it can carry (BIBLE §18).
 */
export const againstKind = (scenario: Scenario, id: string): Scenario => {
  const { level, steelPath, modifiers, statuses = {} } = scenario.enemy;
  return { ...scenario, enemy: { id, level, steelPath, modifiers, statuses } };
};

/** The weapon against each kind of the group, with the modifiers the kind can carry (ABA-595). */
const loadoutsOf = (scenario: Scenario, { loadout }: Setting, members: readonly Member[]) => {
  const { library, assumptions } = loadout;
  const kinds = new Set(members.map(({ id }) => id));
  return new Map(
    [...kinds].map((id) => [id, makeLoadout(againstKind(scenario, id), library, assumptions)]),
  );
};

/**
 * A fight's setups (BIBLE §18): one against the scenario's enemy, or one against each enemy of its
 * group, laid out from the run's draws, each armed against its own enemy and sharing them all.
 * shortcut: each enemy builds the firing mode anew, though most share a kind and its falloff; cache
 * them by kind and distance if a group's runs are too slow (ABA-575).
 */
export const setupsOf = (given: Scenario, setting: Setting): readonly Setup[] => {
  const { group } = given;
  if (group === undefined) return [setupOf(given, setting)];
  const scenario = standingFor(given, setting.loadout.weapon);
  const members = layoutOf(group, { distance: scenario.distance, draw: setting.roller.draw });
  const isMelee = setting.loadout.weapon.melee !== undefined;
  const loadouts = loadoutsOf(scenario, setting, members);
  const alone = members.map(({ id, x, y }) => {
    const loadout = must(loadouts.get(id), 'Each kind has its loadout');
    // A melee weapon moves to each target, and stands beside it (ABA-620).
    const distance = isMelee ? scenario.distance : Math.hypot(x, y);
    const setup = setupOf({ ...againstKind(scenario, id), distance }, { ...setting, loadout });
    return { setup, foe: { ...foeOf(setup, 0), place: { x, y } } };
  });
  const foes = alone.map(({ foe }) => foe);
  const rules = { targeting: group.targeting, retarget: group.retarget ?? RETARGET };
  return alone.map(({ setup }) => ({ ...setup, foes, group: rules }));
};
