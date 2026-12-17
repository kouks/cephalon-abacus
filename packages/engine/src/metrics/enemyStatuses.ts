import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Warning } from '@/build/types';
import type { Taken } from '@/resolve/taken';
import { takenOfStacks } from '@/timeline/enemyState';
import type { EnemyState } from '@/timeline/enemyState';
import type { Statuses } from '@/timeline/statuses';
import { rampedUp } from '@/timeline/ramp';
import { addStack, NO_STATUSES } from '@/timeline/statuses';
import type { Capped } from '@/timeline/statusRules';
import { statusRuleOf } from '@/timeline/statusRules';

import type { Caps } from './enemyCaps';
import { enemyCaps, heldOf, withOverguard } from './enemyCaps';

type OnEnemy = {
  /** Each status's stacks, at no more than the enemy takes. */
  readonly stacks: readonly (readonly [string, number])[];
  readonly taken: readonly Taken[];
  readonly warnings: readonly Warning[];
};

/** The most stacks of a status this enemy takes: the status's own, and its caps. */
export const mostOf = (status: string, library: Library, enemy: Capped) => {
  const { stacking, cap = Number.POSITIVE_INFINITY } = statusRuleOf(status, library, enemy);
  return Math.min(stacking.kind === 'capped' ? stacking.most : Number.POSITIVE_INFINITY, cap);
};

/**
 * What the statuses the scenario puts on the enemy do to its hits (BIBLE §8), at no more stacks than
 * it takes: under its caps, and Cold's 4 while it has Overguard left.
 */
export const enemyStatuses = (
  { statuses = {} }: Scenario['enemy'],
  library: Library,
  enemy: Capped,
): OnEnemy => {
  const entries = Object.entries(statuses);
  const known = entries
    .filter(([status]) => library.statuses.has(status))
    .map(([status, stacks]) => ({ status, stacks, most: mostOf(status, library, enemy) }));
  const warnings: readonly Warning[] = [
    ...entries
      .filter(([status]) => !library.statuses.has(status))
      .map(([status]) => ({ code: 'unknownStatus', status }) as const),
    ...known
      .filter(({ stacks, most }) => stacks > most)
      .map((entry) => ({ code: 'statusAboveMost', ...entry }) as const),
  ];
  const stacks = known.map(({ status, stacks, most }) => [status, Math.min(stacks, most)] as const);
  return { stacks, taken: takenOfStacks(stacks, library), warnings };
};

/** The scenario's statuses on the enemy and those the build keeps there, the larger of each (ABA-518). */
const withHeld = (enemy: Scenario['enemy'], held: ReadonlyMap<string, number>) => {
  if (held.size === 0) return enemy;
  const { statuses: given = {} } = enemy;
  const all = new Set([...Object.keys(given), ...held.keys()]);
  const most = (status: string) => Math.max(given[status] ?? 0, held.get(status) ?? 0);
  return {
    ...enemy,
    statuses: Object.fromEntries([...all].map((status) => [status, most(status)])),
  };
};

/**
 * The statuses on the enemy, the scenario's and those the build keeps there, under its caps and what
 * the build adds to them.
 */
export const statedStatuses = (
  scenario: Scenario,
  loadout: Caps,
  enemy: Pick<EnemyState, 'left'>,
) =>
  enemyStatuses(
    withHeld(scenario.enemy, heldOf(loadout)),
    loadout.library,
    withOverguard(enemyCaps(scenario, loadout), enemy),
  );

/** How many status types the scenario puts on the enemy, with its statuses and its DoT stacks (BIBLE §5). */
export const statusTypesOf = (
  stacks: OnEnemy['stacks'],
  { dots = [] }: Scenario['enemy'],
  library: Library,
): number => {
  const presence = new Map(stacks.map(([status, count]) => [status, Math.min(count, 1)]));
  for (const { status } of dots) if (library.statuses.has(status)) presence.set(status, 1);
  return [...presence.values()].reduce((sum, share) => sum + share, 0);
};

/**
 * The statuses the scenario puts on the enemy, which stay all fight, at no more stacks than it takes
 * (BIBLE §8).
 */
export const startingStatuses = (
  scenario: Scenario,
  loadout: Caps,
  enemy: EnemyState,
): Statuses => {
  const { library } = loadout;
  const capped = enemyCaps(scenario, loadout);
  return statedStatuses(scenario, loadout, enemy).stacks.reduce(
    (statuses, [status, amount]) =>
      addStack(
        statuses,
        { status, at: 0, amount, duration: Number.POSITIVE_INFINITY },
        statusRuleOf(status, library, capped),
      ),
    NO_STATUSES,
  );
};

/** The statuses the scenario puts on the enemy, and their ramps, which are all the way up (BIBLE §8). */
export const startingOf = (scenario: Scenario, loadout: Caps, enemy: EnemyState) => {
  const statuses = startingStatuses(scenario, loadout, enemy);
  return { statuses, ramps: rampedUp(statuses, loadout.library) };
};
