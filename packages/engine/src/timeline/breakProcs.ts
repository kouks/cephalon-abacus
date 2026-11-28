import type { Layer } from '@abacus/data/schema/damageTypeRule';

import type { BuiltAttack } from '@/build/buildAttack';
import type { LayersLeft } from '@/resolve/applyHit';
import { factionFactor } from '@/resolve/factors/bonusFactors';
import { statusDamageFactor } from '@/resolve/dot/tick';

import type { EnemyState } from './enemyState';
import type { Fight } from './pellet';
import type { Added, Statuses } from './statuses';
import { addStack, stacksAt } from './statuses';
import { statusRuleOf } from './statusRules';

/** What a hit or tick left of the enemy's layers: each outcome, with how much of it it is. */
export type Outcomes = readonly (readonly [number, LayersLeft])[];

type Breaking = { readonly built: BuiltAttack; readonly fight: Fight };

/** How much of a hit or tick breaks a layer: the share of its outcomes that leave none of what was. */
const brokenShare = (layer: Layer, before: LayersLeft, outcomes: Outcomes) =>
  before[layer] <= 0
    ? 0
    : outcomes.reduce((sum, [share, after]) => (after[layer] <= 0 ? sum + share : sum), 0);

/**
 * The procs that the statuses on the enemy give it when a layer they amplify breaks (BIBLE §8, the
 * wiki's Magnetic page): Magnetic's Electricity. Its seed is a share of the layer's most for each stack
 * the enemy had before the hit, with faction and status damage in it as in a hit's procs, so both
 * count twice. It lasts as status duration makes it, and ticks on the enemy's pulse. In expected value
 * it is as much of one as the hit is likely to break the layer.
 */
export const breakProcs = (
  state: EnemyState,
  outcomes: Outcomes,
  { built, fight }: Breaking,
): readonly Added[] =>
  [...state.statuses.keys()].flatMap((status) => {
    const onBreak = fight.library.statuses.get(status)?.onBreak;
    const stacks = stacksAt(state.statuses, status, state.at);
    if (onBreak === undefined || stacks <= 0) return [];
    const proc = fight.library.statuses.get(onBreak.proc);
    const duration =
      (proc?.duration ?? Number.POSITIVE_INFINITY) * built.stats.statusDuration.value;
    const bonuses =
      factionFactor(built.totals, fight.target).value * statusDamageFactor(built.procTotals).value;
    const own = built.assumptions.breakProcHasOne ? 0 : 1;
    return onBreak.layers.flatMap((layer): readonly Added[] => {
      const amount = brokenShare(layer, state.left, outcomes);
      if (amount <= 0) return [];
      const seed = onBreak.seedPerStack * stacks * fight.most[layer] * bonuses - own;
      return [
        {
          status: onBreak.proc,
          at: state.at,
          amount,
          duration,
          dot: { seed, built, since: state.at },
        },
      ];
    });
  });

/** The statuses with the procs added, under the enemy's caps. */
export const withProcs = (statuses: Statuses, added: readonly Added[], fight: Fight): Statuses =>
  added.reduce(
    (sofar, each) => addStack(sofar, each, statusRuleOf(each.status, fight.library, fight.enemy)),
    statuses,
  );
