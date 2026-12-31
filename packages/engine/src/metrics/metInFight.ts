import type { Scenario } from '@abacus/data/schema/scenario';
import type { Trigger } from '@abacus/data/schema/condition';

import type { Conditional } from '@/build/types';
import type { InFight } from '@/timeline/switches';

type Casting = Pick<Scenario, 'castRate'>;

type Fought = {
  /** What its kills are besides kills (`killTriggersOf`). */
  readonly kills: readonly Trigger[];
  /** A module is cast in place of a reload (ABA-388). */
  readonly castsToReload: boolean;
};

/**
 * The triggers a fight holds as the scenario sets them that this one meets: an ability cast, where
 * it has casts (ABA-341), and a melee or heavy attack kill with an attack whose kills are, whose stacks
 * run out as on-kill ones do, kills or none (ABA-608, ABA-424, ABA-667).
 */
const metOf = ({ castRate = 0 }: Casting, { kills, castsToReload }: Fought) =>
  new Set<Trigger>([
    ...(castRate > 0 || castsToReload ? (['onAbilityCast'] as const) : []),
    ...kills,
  ]);

/** The build's conditionals in a fight: those on a trigger it meets earn stacks, not stay as set. */
export const metInFight = (
  conditionals: readonly Conditional[],
  scenario: Casting,
  fought: Fought,
): readonly InFight[] => {
  const met = metOf(scenario, fought);
  return conditionals.map((each) =>
    met.has(each.trigger) ? { ...each, earnsInFight: true as const } : each,
  );
};
