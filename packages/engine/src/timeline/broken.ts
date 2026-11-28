import type { Layer } from '@abacus/data/schema/damageTypeRule';

import type { LayersLeft } from '@/resolve/applyHit';

/** What a hit or tick left of the enemy's layers: each outcome, with how much of it it is. */
export type Outcomes = readonly (readonly [number, LayersLeft])[];

/** How likely each layer that can break was broken: by a hit, a tick, or a trigger pull's pellets. */
export type Broken = { readonly overguard: number; readonly shield: number };

export const NOTHING_BROKEN: Broken = { overguard: 0, shield: 0 };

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
