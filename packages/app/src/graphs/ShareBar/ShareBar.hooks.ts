import { assignInlineVars } from '@vanilla-extract/dynamic';

import { formatDamage, formatShare } from '@/format/numbers';

import type { ShareBarProps } from './ShareBar';
import * as styles from './ShareBar.css';

/** Each part's share of the whole, its segment as wide, and its swatch in the legend. */
export const useShareBar = ({ label, column, valueColumn, shares }: ShareBarProps) => {
  const total = shares.reduce((sum, { value }) => sum + value, 0);
  const parts = shares
    .filter(({ value }) => value > 0)
    .map(({ id, label: name, value, color, isHatched = false }) => ({
      id,
      label: name,
      damage: formatDamage(value),
      share: formatShare(total > 0 ? value / total : 0),
      isHatched,
      value,
      color: assignInlineVars({ [styles.shareColor]: color }),
    }));
  return {
    segments: parts.map(({ id, isHatched, value, color }) => ({
      id,
      className: isHatched ? styles.hatched : styles.segment,
      style: { flexGrow: value, ...color },
    })),
    legend: parts.map(({ id, label: name, share, isHatched, color }) => ({
      id,
      label: name,
      share,
      className: isHatched ? styles.hatchedSwatch : styles.swatch,
      style: color,
    })),
    table: {
      caption: label,
      columns: valueColumn === undefined ? [column, 'Share'] : [column, valueColumn, 'Share'],
      rows: parts.map(({ label: name, damage, share }) =>
        valueColumn === undefined ? [name, share] : [name, damage, share],
      ),
    },
  };
};
