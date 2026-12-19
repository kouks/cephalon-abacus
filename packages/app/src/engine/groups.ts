import type { Library } from '@abacus/data/load/library';
import type { Formation, Formed, RosterEntry } from '@abacus/data/schema/group';
import type { Scenario } from '@abacus/data/schema/scenario';
import { evaluate, groupCounts, groupLayout } from '@abacus/engine';

/** Where a battle group's enemies stand before the fight, and which is taken first, by the engine's rule. */
export const layoutIn = (group: Formed, distance: number, library: Library) =>
  groupLayout({ group, distance }, library);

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
  return layoutIn(group, 0, library).enemies;
};
