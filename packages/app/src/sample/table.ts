import { counterWords } from '@/engine/multipliers';
import type { AttackWords } from '@/format/attackWords';
import { formatCompact, formatShare, formatShort, formatStat } from '@/format/numbers';

import type { Line } from './lines';

/**
 * Health, shields, Overguard and armor are whole numbers, shortened from a million; the gauge is a
 * share of full (ABA-478); the combo counter is in hits, with its multiplier (ABA-385); a Tennokai
 * opportunity is up or not; the magazine is in rounds of full.
 */
export const lineWords = ({ id, most }: Line, value: number, { comboMost }: AttackWords) => {
  if (id === 'combo') return counterWords(value, comboMost);
  // Its rounds of the full magazine, as the counter shows them: 23 / 60 (ABA-549).
  if (id === 'magazine') return `${formatStat(value)} / ${formatStat(most)}`;
  if (id === 'tennokai') return value > 0 ? 'Up' : 'None';
  return id === 'gauge' ? formatShare(value) : formatShort(value);
};

/** A scale's ticks, top to 0; none where nothing is drawn. */
export const ticksOf = (most: number) =>
  most > 0 ? [formatCompact(most), formatCompact(Number((most / 2).toPrecision(2))), '0'] : [];

/** The lines' scale: its most where a line is alone, or each line's own most; the gauge's is full. */
export const sideOf = (lines: readonly Line[]) => {
  const [line] = lines;
  if (line === undefined) return [];
  return lines.length === 1 && line.id !== 'gauge' ? ticksOf(line.most) : ['100%', '50%', '0'];
};
