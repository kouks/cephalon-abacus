import { countAt } from './combo';
import type { Context, Fighting } from './fighting';
import { statusHits } from './statusHits';
import type { ProcTick } from './ticking';

/**
 * The counter after a DoT proc's tick: its hits, which start the timer again as any hit's do.
 * shortcut: a status whose stacks tick together (a pulse) adds none; Bleed, the one that builds
 * combo, ticks on its own.
 */
export const tickedCombo = (
  { combo: setup, fight }: Context,
  { combo }: Fighting,
  { at, proc }: ProcTick,
): { readonly combo?: NonNullable<Fighting['combo']> } => {
  if (setup === undefined || combo === undefined) return {};
  const { rules } = setup;
  const hits = statusHits(rules, [{ status: proc.dot.status, count: proc.share }], fight.roller);
  if (hits === 0) return {};
  return {
    combo: { count: countAt(combo, { at }, rules) + hits, since: at, until: at + rules.duration },
  };
};
