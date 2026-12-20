/** What a shot's hits meet by where they land, or how many do (`timeline/shotCounts.ts`). */
export const SHOT_TRIGGERS = [
  /**
   * Hits of the weapon's own that land together, once however many, but once an enemy a projectile
   * hits, or Blast stacks whose fuse runs out: Secondary Enervate (Pavel, ABA-609).
   */
  'onHitTogether',
  /** Hits that land together have an orange crit or higher, once however many: Secondary Enervate's reset. */
  'onBigCrit',
  /** A shot's pellets hit weak points three times or more, or elsewhere as often: Shotgun Chipflip. */
  'onThreeWeakPointHits',
  'onThreeOtherHits',
  /** A shot goes through to a second enemy, or a third, once each: Sentient Barrage's charges. */
  'onSecondEnemyHit',
  'onThirdEnemyHit',
  /** A hit lands on Overguard: Primary Darkshot. */
  'onOverguardHit',
  /** A shot hits an enemy that had Electricity on it, once a shot: Galvanic Reload. */
  'onElectrifiedHit',
] as const;
