import { formatBonus, formatDamage, formatSeconds } from '@/format/numbers';

import type { Metric } from '../results';
import type { ComparisonTableProps } from './ComparisonTable';

type Direction = 'better' | 'worse' | 'same';

/** A change in words, "+18% vs A", and whether it helps: a shorter time to kill does. */
const changeOf = (metric: Metric, base: Metric | undefined, baseline: string) => {
  if (metric.value === undefined || base?.value === undefined || base.value === 0) return undefined;
  const by = metric.value / base.value - 1;
  const gain = metric.unit === 'seconds' ? -by : by;
  const direction: Direction = gain > 0 ? 'better' : gain < 0 ? 'worse' : 'same';
  return { text: `${formatBonus(by)} vs ${baseline}`, direction };
};

const valueOf = ({ value, unit }: Metric) =>
  value === undefined ? '—' : unit === 'damage' ? formatDamage(value) : formatSeconds(value);

/** A row for each metric, a cell for each build, the others with their change. */
export const useComparisonTable = ({ builds, baseline }: ComparisonTableProps) => {
  const base = builds.find(({ id }) => id === baseline);
  return {
    columns: builds.map(({ id, label }) => ({ id, label })),
    rows: (builds[0]?.metrics ?? []).map(({ label }, index) => ({
      label,
      cells: builds.map(({ id, metrics }) => {
        const metric = metrics[index];
        return {
          id,
          value: metric === undefined ? '—' : valueOf(metric),
          change:
            id === baseline || metric === undefined || base === undefined
              ? undefined
              : changeOf(metric, base.metrics[index], base.short),
        };
      }),
    })),
  };
};
