import type { Scenario } from '@abacus/data/schema/scenario';
import type { Trigger } from '@abacus/data/schema/condition';

import type { Conditional } from '@/build/types';
import type { InFight } from '@/timeline/switches';

type Rates = Pick<Scenario, 'group' | 'killRate' | 'castRate'>;

type Fought = {
  readonly isMelee: boolean;
  /** A module is cast in place of a reload (ABA-388). */
  readonly castsToReload: boolean;
};

/**
 * The triggers a fight holds as the scenario sets them that this one meets: an ability cast, where
 * it has casts (ABA-341), and a melee kill, where a melee weapon's fight has kills, a group's own or
 * those elsewhere (ABA-608).
 */
const metOf = ({ group, killRate = 0, castRate = 0 }: Rates, { isMelee, castsToReload }: Fought) =>
  new Set<Trigger>([
    ...(castRate > 0 || castsToReload ? (['onAbilityCast'] as const) : []),
    ...(isMelee && (group !== undefined || killRate > 0) ? (['onMeleeKill'] as const) : []),
  ]);

/** The build's conditionals in a fight: those on a trigger it meets earn stacks, not stay as set. */
export const metInFight = (
  conditionals: readonly Conditional[],
  rates: Rates,
  fought: Fought,
): readonly InFight[] => {
  const met = metOf(rates, fought);
  return conditionals.map((each) =>
    met.has(each.trigger) ? { ...each, earnsInFight: true as const } : each,
  );
};
