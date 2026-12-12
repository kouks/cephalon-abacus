import type { BuiltAttack } from '@/build/buildAttack';
import { rebased } from '@/build/composition/composeDamage';

import type { Taken } from './taken';
import { withContributions, withTaken } from './taken';

/**
 * The attack with what the status types its hit meets add to it, its modded base rebuilt from them
 * (Condition Overload, BIBLE §5). In expected value, a status type counts as likely as it is there.
 */
export const withStatusTypes = (built: BuiltAttack, count: number): BuiltAttack => {
  const { perStatusType } = built;
  if (perStatusType === undefined) return built;
  if (count === 0) return { ...built, statusTypes: 0 };
  const added = perStatusType.map((each) => ({ ...each, value: each.value * count }));
  const totals = withContributions(built.totals, added);
  return {
    ...built,
    totals,
    composition: rebased(built.composition, totals, built.attack),
    statusTypes: count,
  };
};

type Meets = {
  readonly taken: readonly Taken[];
  readonly statusTypes: number;
  readonly stacks?: ReadonlyMap<string, number> | undefined;
};

/** The attack as its hit meets the enemy: what its statuses take, their types and their stacks. */
export const metEnemy = (
  built: BuiltAttack,
  { taken, statusTypes, stacks }: Meets,
): BuiltAttack => {
  const met = withStatusTypes(withTaken(built, taken), statusTypes);
  return stacks === undefined || met.procHooks === undefined ? met : { ...met, stacks };
};
