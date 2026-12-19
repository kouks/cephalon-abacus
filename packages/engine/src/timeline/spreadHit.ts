import type { SpreadHit } from '@/hooks/registry';
import { HOOKS } from '@/hooks/registry';
import { factor } from '@/resolve/factors/factor';

import { aroundOf } from './around';
import type { Context } from './fighting';
import { foeNow, foeOf } from './foes';
import { type Handled, type Pull, onBody, pulledOn } from './reached';
import { stacksOn } from './statuses';

/** What the build's hooks spread of a pull's hits, from the stacks it left on its enemy. */
const spreadsOf = (pull: Pull, stacks: ReadonlyMap<string, number>): readonly SpreadHit[] => {
  const procHooks = pull.strikes[0]?.built.procHooks;
  return (procHooks?.ids ?? []).flatMap((id) => {
    const share = procHooks?.shares.get(id) ?? 1;
    return HOOKS.get(id)?.spreadHit?.({ stacks, share }) ?? [];
  });
};

/** The pull's strikes on another enemy's body, at a share of them, as likely as the spread. */
const spreadOn = (
  context: Context,
  handled: Handled,
  spread: Pull & { readonly hit: SpreadHit },
) => {
  const { hit, enemy, weight } = spread;
  const { fight } = foeOf(context, enemy);
  const passed = factor('spread', hit.share);
  const strikes = spread.strikes.map((strike) => ({ ...onBody(strike, fight), passed }));
  return pulledOn(context, handled, {
    ...spread,
    strikes,
    weight: weight * hit.likely,
    isQuiet: true,
  });
};

/**
 * A pull's hits spreading to the other enemies around its own, as a hook says (BIBLE §14, §18):
 * Secondary Irradiate's 180%. Each takes the pull's strikes as hits of its own on its body, at the
 * hook's share, meeting no trigger. The pull's own stacks count, so the hit that brings the 10th
 * spreads [shortcut], and only the target's hits spread, not those that reach the others.
 */
export const spreadHits = (context: Context, handled: Handled, pull: Pull): Handled => {
  if (context.foes.length < 2) return handled;
  const stacks = stacksOn(foeNow(handled.state, pull.enemy).enemy.statuses, pull.at);
  return spreadsOf(pull, stacks).reduce((sofar, hit) => {
    const around = aroundOf(context, sofar.state, { from: pull.enemy, reach: hit.reach });
    return around.reduce((each, enemy) => spreadOn(context, each, { ...pull, hit, enemy }), sofar);
  }, handled);
};
