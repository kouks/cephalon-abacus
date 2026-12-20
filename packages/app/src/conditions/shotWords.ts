import type { SHOT_TRIGGERS } from '@abacus/data/schema/shotTriggers';

/** The triggers a shot's hits meet by where they land, or how many do. */
export const SHOT_WORDS: Readonly<Record<(typeof SHOT_TRIGGERS)[number], string>> = {
  onHitTogether: 'on hit',
  onBigCrit: 'on an orange crit or higher',
  onThreeWeakPointHits: 'on 3 weak point hits of one shot',
  onThreeOtherHits: 'on 3 other hits of one shot',
  onSecondEnemyHit: 'on a shot through 2 enemies',
  onThirdEnemyHit: 'on a shot through 3 enemies',
  onOverguardHit: 'on an Overguard hit',
  onElectrifiedHit: 'on a hit on an enemy with Electricity',
};
