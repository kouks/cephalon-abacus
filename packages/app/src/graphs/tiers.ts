import { theme } from '@/theme/Theme.css';

const COLORS = ['white', 'yellow', 'orange', 'red', 'red1', 'red2', 'red3'] as const;
const NAMES = ['White', 'Yellow', 'Orange', 'Red'];

/** A crit tier's name and colour: White, Yellow, Orange, Red, then Red 2 and on, as the reds deepen. */
export const tierOf = (tier: number) => ({
  label: NAMES[tier] ?? `Red ${String(tier - 2)}`,
  color: theme.color.crit[COLORS[Math.min(tier, COLORS.length - 1)] ?? 'white'],
});
