import type { DotTrace } from '@abacus/engine';

/** A DoT's tick and how many land: one of them all where they land at once (Harmony, ABA-660). */
export const shownTicks = ({
  damage,
  times,
  atOnce,
}: Pick<DotTrace, 'damage' | 'times' | 'atOnce'>) =>
  atOnce === true ? { damage: damage * times.length, ticks: 1 } : { damage, ticks: times.length };
