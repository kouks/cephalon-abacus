import { counterWords } from '@/engine/multipliers';
import type { AttackWords } from '@/format/attackWords';
import { formatCompact, formatShort, formatStat } from '@/format/numbers';

import type { Line } from './lines';

/**
 * Health, shields, Overguard and armor are whole numbers, shortened from a million; the gauge isn't;
 * the combo counter is in hits, with its multiplier (ABA-385); a Tennokai opportunity is up or not.
 */
export const lineWords = ({ id }: Line, value: number, { comboMost }: AttackWords) => {
  if (id === 'combo') return counterWords(value, comboMost);
  if (id === 'tennokai') return value > 0 ? 'Up' : 'None';
  return id === 'gauge' ? formatStat(value) : formatShort(value);
};

/** A scale's ticks, top to 0; none where nothing is drawn. */
export const ticksOf = (most: number) =>
  most > 0 ? [formatCompact(most), formatCompact(Number((most / 2).toPrecision(2))), '0'] : [];

/** The lines' scale: its most where a line is alone, or each line's own most. */
export const sideOf = (lines: readonly Line[]) => {
  const [line] = lines;
  if (line === undefined) return [];
  return lines.length === 1 ? ticksOf(line.most) : ['100%', '50%', '0'];
};
