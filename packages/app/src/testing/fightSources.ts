import type { SimulationResult } from '@abacus/engine';

import type { Share } from '@/graphs/series';
import { theme } from '@/theme/Theme.css';

import { library } from './library';

const STATUS_COLORS = new Map(Object.entries(theme.color.status));

/** Damage by source: direct hits, then each status's ticks, the DoT split as the traced ticks split it. */
export const sourcesOf = ({ direct, dot, ticks }: SimulationResult): readonly Share[] => {
  const byStatus = new Map<string, number>();
  for (const { status, damage, share } of ticks) {
    byStatus.set(status, (byStatus.get(status) ?? 0) + damage * share);
  }
  const traced = [...byStatus.values()].reduce((a, b) => a + b, 0);
  return [
    { id: 'direct', label: 'Direct hits', value: direct, color: theme.color.crit.white },
    ...[...byStatus].map(([status, damage]) => ({
      id: status,
      label: `${library.statuses.get(status)?.name ?? status} ticks`,
      value: traced > 0 ? (dot * damage) / traced : 0,
      color: STATUS_COLORS.get(status) ?? theme.color.text.muted,
      isHatched: true,
    })),
  ];
};
