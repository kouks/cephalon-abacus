import { rivenKindOf } from '@abacus/data/riven/rivenReading';
import type { RivenStatId } from '@abacus/data/riven/rivenStats';
import type { Weapon } from '@abacus/data/schema/weapon';

import {
  draftReadingOf,
  type RivenDraft,
  type Side,
  signedOf,
  type StatDraft,
  type Traits,
  unitOf,
} from './rivenDraft';

/** A value for a stat picked with no value yet, signed as its place signs it. */
const nominalOf = (stat: RivenStatId, side: Side & { isNegative: boolean }) =>
  signedOf(stat, unitOf(stat) === 'multiplier' ? 1.5 : 1, side);

/**
 * What each picked stat rolls, by its place, its value typed or not (ABA-370): one not typed yet
 * counts as its place signs it. Only the ranges are read off it, not the name.
 */
export const rangesOf = (draft: RivenDraft, weapon: Weapon, traits: Traits) => {
  const side = { kind: rivenKindOf(weapon), traits };
  const valued =
    (isNegative: boolean) =>
    (typed: StatDraft): StatDraft =>
      typed.stat === undefined || typed.value !== undefined
        ? typed
        : { stat: typed.stat, value: nominalOf(typed.stat, { ...side, isNegative }) };
  const { positives, negative } = draft;
  const full = {
    positives: positives.map(valued(false)),
    negative: negative && valued(true)(negative),
  };
  return draftReadingOf(full, weapon, traits).stats;
};
