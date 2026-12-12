import type { BuiltAttack } from '@/build/buildAttack';
import { rebased } from '@/build/composition/composeDamage';

import type { Taken } from './taken';
import { withContributions, withTaken } from './taken';

type Meets = {
  readonly taken: readonly Taken[];
  readonly statusTypes: number;
  readonly stacks?: ReadonlyMap<string, number> | undefined;
};

/**
 * The attack with what its effects that scale with what its hit meets add to it there, its modded
 * base rebuilt from them (BIBLE §5, §13): Condition Overload's status types, Secondary Shiver's Cold
 * stacks. In expected value, each counts as likely as it is there.
 */
const withMet = (built: BuiltAttack, { statusTypes, stacks = new Map() }: Meets): BuiltAttack => {
  const { atHit } = built;
  if (atHit === undefined) return built;
  const added = atHit({ statusTypes, stacks });
  if (added.length === 0) return { ...built, statusTypes };
  const totals = withContributions(built.totals, added);
  return {
    ...built,
    totals,
    composition: rebased(built.composition, totals, built.attack),
    statusTypes,
  };
};

/** The attack as its hit meets the enemy: what its statuses take, their types and their stacks. */
export const metEnemy = (built: BuiltAttack, meets: Meets): BuiltAttack => {
  const met = withMet(withTaken(built, meets.taken), meets);
  const { stacks } = meets;
  return stacks === undefined || met.procHooks === undefined ? met : { ...met, stacks };
};
