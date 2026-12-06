import type { BuiltAttack } from '@/build/buildAttack';
import { rebased } from '@/build/composition/composeDamage';

import { withContributions } from './taken';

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
