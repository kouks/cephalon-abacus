import type { Library } from '@abacus/data/load/library';
import type { Formation, Formed, RosterEntry } from '@abacus/data/schema/group';
import type { Scenario } from '@abacus/data/schema/scenario';
import { evaluate, groupCounts, groupLayout } from '@abacus/engine';

/** How far off a group stands, and the weapon that fights it, which moves up where it is a melee one. */
type Standing = Pick<Scenario, 'distance'> & {
  readonly build?: Pick<Scenario['build'], 'weaponId'>;
};

/**
 * Where a battle group's enemies stand before the fight, and which is taken first, by the engine's
 * rule: as near as a melee weapon fights it (ABA-620).
 */
export const layoutIn = (group: Formed, { distance, build }: Standing, library: Library) =>
  groupLayout({ group, distance, ...(build && { weaponId: build.weaponId }) }, library);

/** How many of each kind a roster comes to, by the engine's rule. */
export const countsIn = (roster: readonly RosterEntry[], count: number) =>
  groupCounts(roster, count);

/** What kills an enemy of this kind from full, set up as the scenario's. Absent: it has no stats. */
export const healthOfKind = (scenario: Scenario, id: string, library: Library) =>
  evaluate({ ...scenario, enemy: { ...scenario.enemy, id } }, library).effectiveHealth;

/** How many enemies a formation's picture shows. */
const PICTURED = 12;

/** A formation's places, for its picture: any enemy stands in, as which is where doesn't show. */
export const placesIn = (formation: Formation, library: Library) => {
  const [id = ''] = library.enemies.keys();
  const roster = [{ id, count: PICTURED }];
  const group = { formation, count: PICTURED, roster, targeting: { rule: 'value' } } as const;
  return layoutIn(group, { distance: 0 }, library).enemies;
};
