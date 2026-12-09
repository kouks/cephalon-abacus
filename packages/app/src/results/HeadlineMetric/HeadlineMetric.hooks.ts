import { formatBonus, formatDamage, formatSeconds, formatStat } from '@/format/numbers';

import type { HeadlineMetricProps } from './HeadlineMetric';

const spreadOf = ({ unit, spread }: HeadlineMetricProps) => {
  if (spread === undefined) return undefined;
  return unit === 'damage'
    ? `${formatDamage(spread.p10)}–${formatDamage(spread.p90)}`
    : `${formatStat(spread.p10)}–${formatStat(spread.p90)} s`;
};

/** The value in its unit, its spread, and its change in words: "+18% vs A". */
export const useHeadlineMetric = (props: HeadlineMetricProps) => {
  const { value, unit, change } = props;
  const format = unit === 'damage' ? formatDamage : formatSeconds;
  return {
    value: value === undefined ? '—' : format(value),
    spread: spreadOf(props),
    change: change === undefined ? undefined : `${formatBonus(change.by)} vs ${change.baseline}`,
  };
};
