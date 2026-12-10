import { FIT_NOTES, marksOf, materialOf, setMarksOf, shownDrain } from '../cards';
import type { ModCardProps } from './ModCard';

/** Characters of description past which it is set a size down. */
const LONG = 90;

/** Its material, the drain to show and what its slot did to it, its pips and set marks. */
export const useModCard = ({ mod, rank, drain, fit = 'neutral', set }: ModCardProps) => {
  const most = mod.rank?.max ?? 0;
  const at = rank ?? most;
  return {
    material: materialOf(mod),
    drain: shownDrain(mod, at, drain),
    fit,
    drainNote: FIT_NOTES[fit],
    lines: mod.description ?? [],
    isLong: (mod.description ?? []).join(' ').length > LONG,
    pips: marksOf(most, at),
    rankLabel: `Rank ${String(at)} of ${String(most)}`,
    ...setMarksOf(set),
  };
};
