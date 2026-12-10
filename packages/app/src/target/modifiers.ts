import type { Module } from '@abacus/data/schema/module';

import { formatBonus, formatShare } from '@/format/numbers';

const LIST = new Intl.ListFormat('en', { type: 'conjunction' });

/** What the enemy takes less or more of: the `enemy.damage` bucket (BIBLE §10). */
const TAKEN = 'enemy.damage';

/**
 * What a mission modifier does to the damage the enemy takes, in words: "90% damage reduction from
 * primary and secondary weapons", "+15% damage taken".
 */
export const modifierWords = ({ effects }: Module): string =>
  effects
    .filter(({ bucket, op }) => bucket === TAKEN && op === 'MULTIPLY')
    .map(({ value, filter }) => {
      const share = typeof value === 'number' ? value : value.value;
      const amount =
        share < 0
          ? `${formatShare(-share)} damage reduction`
          : `${formatBonus(share)} damage taken`;
      const tags = filter?.attackTags;
      return tags === undefined ? amount : `${amount} from ${LIST.format(tags)} weapons`;
    })
    .join(', ');
