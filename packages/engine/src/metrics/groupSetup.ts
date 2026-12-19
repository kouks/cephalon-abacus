import type { Scenario } from '@abacus/data/schema/scenario';

import type { Member } from '@/group/layout';
import { layoutOf } from '@/group/layout';
import type { Setup } from '@/timeline/fighting';
import { foeOf } from '@/timeline/foes';

import type { Setting } from './fightSetup';
import { setupOf } from './fightSetup';

/** Seconds from a kill to the next shot, where the scenario's group doesn't say (BIBLE §18). */
export const RETARGET = 0.5;

/**
 * A group's enemy as the scenario's own: of its kind, at its level, Steel Path and modifiers, with
 * its statuses, and at its distance, or beside it for a melee weapon, which moves to each target
 * (BIBLE §18).
 */
const memberOf = (scenario: Scenario, { id, x, y }: Member, isMelee: boolean): Scenario => {
  const { level, steelPath, modifiers, statuses = {} } = scenario.enemy;
  const distance = isMelee ? scenario.distance : Math.hypot(x, y);
  return { ...scenario, enemy: { id, level, steelPath, modifiers, statuses }, distance };
};

/**
 * A fight's setups (BIBLE §18): one against the scenario's enemy, or one against each enemy of its
 * group, laid out from the run's draws, each armed against its own enemy and sharing them all.
 * shortcut: each enemy builds the firing mode anew, though most share a kind and its falloff; cache
 * them by kind and distance if a group's runs are too slow (ABA-575).
 */
export const setupsOf = (scenario: Scenario, setting: Setting): readonly Setup[] => {
  const { group } = scenario;
  if (group === undefined) return [setupOf(scenario, setting)];
  const members = layoutOf(group, { distance: scenario.distance, draw: setting.roller.draw });
  const isMelee = setting.loadout.weapon.melee !== undefined;
  const alone = members.map((member) => {
    const setup = setupOf(memberOf(scenario, member, isMelee), setting);
    return { setup, foe: { ...foeOf(setup, 0), place: { x: member.x, y: member.y } } };
  });
  const foes = alone.map(({ foe }) => foe);
  const rules = { targeting: group.targeting, retarget: group.retarget ?? RETARGET };
  return alone.map(({ setup }) => ({ ...setup, foes, group: rules }));
};
