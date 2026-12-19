import type { Attack } from '@abacus/data/schema/attack';

import type { BucketTotals } from '@/build/totalBuckets';

import { type ModdedStat, basedOn, modStat, totalIn } from './moddedStat';

const BUCKET = 'multishot';

/**
 * Its multishot after mods: of 7 beams of which they multiply 6, +120% makes 14.2 (T-138). A bonus
 * then counts 6/7 of itself, which the working shows.
 */
export const modMultishot = (
  { multishot, beam }: Pick<Attack, 'multishot' | 'beam'>,
  totals: BucketTotals,
): ModdedStat => {
  const buckets = basedOn(totals, BUCKET);
  if (beam?.unmultiplied === undefined) return modStat(totals, multishot, buckets);
  const total = totalIn(totals, BUCKET);
  const by = (multishot - beam.unmultiplied) / multishot;
  const scaled = {
    ...total,
    stacking: total.stacking * by,
    scaled: { bucket: BUCKET, by, why: 'beams' as const },
  };
  return modStat(new Map([...totals, [BUCKET, scaled]]), multishot, buckets);
};
