import type { Layer } from '@abacus/data/schema/damageTypeRule';

import type { LayersLeft } from '@/resolve/applyHit';

/** What a hit or tick left of the enemy's layers: each outcome, with how much of it it is. */
export type Outcomes = readonly (readonly [number, LayersLeft])[];

/** How likely each layer that can break was broken: by a hit, a tick, or a trigger pull's pellets. */
export type Broken = { readonly overguard: number; readonly shield: number };

export const NOTHING_BROKEN: Broken = { overguard: 0, shield: 0 };

/** Whether a layer is likely to have broken at all: most hits and ticks break none (ABA-517). */
export const isAnyBroken = ({ overguard, shield }: Broken) => overguard > 0 || shield > 0;

/** How much of a hit or tick breaks a layer: the share of its outcomes that leave none of what was. */
const brokenShare = (layer: Layer, before: LayersLeft, outcomes: Outcomes) =>
  before[layer] <= 0
    ? 0
    : outcomes.reduce((sum, [share, after]) => (after[layer] <= 0 ? sum + share : sum), 0);

/** What a hit or tick broke, from what there was before it. */
export const brokenBy = (before: LayersLeft, outcomes: Outcomes): Broken => ({
  overguard: brokenShare('overguard', before, outcomes),
  shield: brokenShare('shield', before, outcomes),
});

/** Two hits' breaks as one, as likely as either broke it, at most surely. */
export const bothBroken = (first: Broken, second: Broken): Broken => ({
  overguard: Math.min(first.overguard + second.overguard, 1),
  shield: Math.min(first.shield + second.shield, 1),
});

/** Below this, the outcomes are all of a hit: their shares may never add up to exactly 1. */
const WHOLE = 1e-9;

/**
 * What is left after a pellet or a tick: its outcomes mixed by share, and the rest of it unhit. A
 * share past 1 is several at once, as the tick of a stack of two procs, so less than none is unhit
 * (ABA-355); nothing goes below none. The neutral dummy's endless health stays endless.
 */
export const leftAfter = (left: LayersLeft, outcomes: Outcomes): LayersLeft => {
  const rest = 1 - outcomes.reduce((sum, [share]) => sum + share, 0);
  const unhit = Math.abs(rest) < WHOLE ? 0 : rest;
  const mix = (layer: keyof LayersLeft) => {
    const before = left[layer];
    if (!Number.isFinite(before)) return before;
    const hit = outcomes.reduce((sum, [share, after]) => sum + share * after[layer], 0);
    return Math.max(unhit * before + hit, 0);
  };
  return { overguard: mix('overguard'), shield: mix('shield'), health: mix('health') };
};
