import { useState } from 'react';

import {
  formatBonus,
  formatDamage,
  formatSeconds,
  formatShort,
  formatStat,
} from '@/format/numbers';

import type { HeadlineMetricProps } from './HeadlineMetric';

const FULL = { damage: formatDamage, seconds: formatSeconds };
const SHORT = { damage: formatShort, seconds: (seconds: number) => `${formatStat(seconds)} s` };

/** The strip of a Monte Carlo metric: its ends, where its median falls between them, and its words. */
const stripOf = ({ unit, value, spread }: HeadlineMetricProps) => {
  if (spread === undefined || value === undefined || spread.p10 === spread.p90) return undefined;
  const { p10, p90, runs } = spread;
  const [low, high] = [SHORT[unit](p10), SHORT[unit](p90)];
  const title = `The middle 80% of ${formatDamage(runs)} runs`;
  return {
    low,
    high,
    at: `${String(((value - p10) / (p90 - p10)) * 100)}%`,
    title,
    range: `${FULL[unit](p10)} to ${FULL[unit](p90)}`,
    // After the ends, for screen readers alone: its name is what it shows, as voice control needs.
    heard: `, ${title.toLowerCase()}`,
  };
};

/**
 * The value in its unit, its change in words, "+18% vs A", and its strip, whose tooltip opens on a
 * press too, since a phone has no hover.
 */
export const useHeadlineMetric = (props: HeadlineMetricProps) => {
  const { value, unit, change } = props;
  const [isOpen, setOpen] = useState(false);
  return {
    value: value === undefined ? '—' : FULL[unit](value),
    strip: stripOf(props),
    change: change === undefined ? undefined : `${formatBonus(change.by)} vs ${change.baseline}`,
    isOpen,
    handleOpenChange: setOpen,
    handlePress: () => {
      setOpen(true);
    },
  };
};
