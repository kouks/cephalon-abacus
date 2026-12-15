/**
 * How likely a hit is to be of a tier: 0 white, 1 yellow, 2 orange, 3 red, 4 to 6 red! to red!!!,
 * and up. `boost` multiplies the tier on top of its crit: Attrition's ×21 on white hits (absent: 1).
 */
export type TierChance = {
  readonly tier: number;
  readonly chance: number;
  readonly boost?: number;
};

/** A chance to raise a hit's tier by one: a body part that promotes hits, or the Vigilante set. */
export type TierRaise = {
  readonly chance: number;
  /** The lowest tier it raises. */
  readonly from: number;
};

/** A chance that a hit of one tier deals × `times` more: Attrition's 50% of ×21 on white hits. */
export type TierBoost = { readonly tier: number; readonly chance: number; readonly times: number };

/** Whether two entries are the same share of a hit: one tier, boosted or not. */
export const isSameTier = (a: TierChance, b: TierChance): boolean =>
  a.tier === b.tier && (a.boost ?? 1) === (b.boost ?? 1);

/** One entry per tier and boost that can happen, in the order given. */
const tally = (entries: readonly TierChance[]): readonly TierChance[] => {
  const kept: TierChance[] = [];
  for (const entry of entries) {
    const index = kept.findIndex((each) => isSameTier(each, entry));
    const same = kept[index];
    if (same === undefined) kept.push(entry);
    else kept[index] = { ...same, chance: same.chance + entry.chance };
  }
  return kept.filter(({ chance }) => chance > 0);
};

const raise = (tiers: readonly TierChance[], { chance: odds, from }: TierRaise) =>
  tally(
    tiers.flatMap(({ tier, chance }) =>
      tier < from
        ? [{ tier, chance }]
        : [
            { tier, chance: chance * (1 - odds) },
            { tier: tier + 1, chance: chance * odds },
          ],
    ),
  );

const boost = (tiers: readonly TierChance[], { tier: at, chance: odds, times }: TierBoost) =>
  tally(
    tiers.flatMap((entry) =>
      entry.tier === at && entry.boost === undefined
        ? [
            { ...entry, chance: entry.chance * (1 - odds) },
            { ...entry, chance: entry.chance * odds, boost: times },
          ]
        : [entry],
    ),
  );

/**
 * Every 100% is a sure tier, and the rest is the chance of one more; a chance below zero is white
 * hits alone (ABA-465). Raises, then boosts, in order.
 */
export const critTiers = (
  critChance: number,
  raises: readonly TierRaise[] = [],
  boosts: readonly TierBoost[] = [],
): readonly TierChance[] => {
  const chance = Math.max(critChance, 0);
  const sure = Math.floor(chance);
  const more = chance - sure;
  const rolled = [
    { tier: sure, chance: 1 - more },
    { tier: sure + 1, chance: more },
  ];
  return boosts.reduce(boost, raises.reduce(raise, tally(rolled)));
};

/** 1 + tier × (crit multiplier − 1). Never negative, however low the multiplier. */
export const tierMultiplier = (tier: number, critMultiplier: number): number =>
  Math.max(1 + tier * (critMultiplier - 1), 0);

/** What a share of a hit multiplies its white damage by: its tier's crit, × its boost. */
export const shareMultiplier = ({ tier, boost = 1 }: TierChance, critMultiplier: number): number =>
  tierMultiplier(tier, critMultiplier) * boost;

/** The mean over the shares: 1 + crit chance × (crit multiplier − 1), unless something changes them. */
export const expectedCrit = (tiers: readonly TierChance[], critMultiplier: number): number =>
  tiers.reduce((sum, entry) => sum + entry.chance * shareMultiplier(entry, critMultiplier), 0);
