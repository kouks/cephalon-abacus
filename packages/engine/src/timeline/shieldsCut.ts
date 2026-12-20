import { aggregate } from '@/build/aggregate';
import { SHIELD_CAPACITY } from '@/resolve/strips';

import type { Armed, Context, Fighting } from './fighting';
import { foeOf } from './foes';

/** How much of an enemy's shields the build has off at the stacks it is armed at: none to all. */
const cutOf = ({ strikes: [first] }: Armed) => {
  const total = first?.built.totals.get(SHIELD_CAPACITY);
  return total === undefined ? 0 : 1 - Math.max(aggregate(total, 1), 0);
};

type Arming = { readonly before: Armed; readonly after: Armed };

/**
 * The shields the enemies alive lose as stacks rise, a share of all they had: Jahu Canticle's 5% a
 * kill (its page, ABA-642). What the build takes off from the start is off already (`cutShield`),
 * and armor needs none of this, as each hit meets the strips of its moment.
 */
export const shieldsCut = (
  context: Context,
  state: Fighting,
  { before, after }: Arming,
): Fighting => {
  const cut = cutOf(after) - cutOf(before);
  if (cut <= 0) return state;
  const foes = state.foes.map((foe, index) => {
    if (foe.diedAt !== undefined) return foe;
    const { left } = foe.enemy;
    const shield = Math.max(left.shield - cut * foeOf(context, index).fight.most.shield, 0);
    return { ...foe, enemy: { ...foe.enemy, left: { ...left, shield } } };
  });
  return { ...state, foes };
};
