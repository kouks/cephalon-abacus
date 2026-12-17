import { countAt } from './combo';
import type { TimelineEvent } from './events';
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

/**
 * The counter after an ability cast: the hits a cast adds (Surging Dash's, ABA-543), which get the
 * combo count chance too (its page: True Punishment counts them).
 */
const castCombo = (
  { combo: setup, fight }: Context,
  { combo }: Fighting,
  at: number,
): { readonly combo?: NonNullable<Fighting['combo']> } => {
  const onCast = setup?.rules.onCast ?? 0;
  if (setup === undefined || combo === undefined || onCast === 0) return {};
  const { rules } = setup;
  const hits = onCast + fight.roller.count(onCast * rules.chance);
  return {
    combo: { count: countAt(combo, { at }, rules) + hits, since: at, until: at + rules.duration },
  };
};

/** A kill elsewhere or a cast: a cast adds its hits to the counter. */
export const onMark = (context: Context, state: Fighting, { kind, at }: TimelineEvent): Fighting =>
  kind === 'cast' ? { ...state, ...castCombo(context, state, at) } : state;
