import { withPoints } from './comboCount';
import type { TimelineEvent } from './events';
import type { Context, Fighting } from './fighting';
import { gainingOf, statusHits } from './statusHits';
import type { ProcTick } from './ticking';

/**
 * The counter after a DoT proc's tick: its hits, which start the timer again as any hit's do.
 * shortcut: a status whose stacks tick together (a pulse) adds none; Bleed, the one that builds
 * combo, ticks on its own.
 */
export const tickedCombo = (
  { combo: setup, roller }: Context,
  { combo }: Fighting,
  { at, proc }: ProcTick,
): { readonly combo?: NonNullable<Fighting['combo']> } => {
  if (setup === undefined || combo === undefined) return {};
  const { rules } = setup;
  const points = statusHits(rules, [{ status: proc.dot.status, count: proc.share }], roller);
  return points === 0 ? {} : { combo: withPoints(combo, { at, points }, rules) };
};

/**
 * The counter after an ability cast: the hits a cast adds (Surging Dash's, ABA-543), which get the
 * combo count chance too (its page: True Punishment counts them).
 */
const castCombo = (
  { combo: setup, roller }: Context,
  { combo }: Fighting,
  at: number,
): { readonly combo?: NonNullable<Fighting['combo']> } => {
  const onCast = setup?.rules.onCast ?? 0;
  if (setup === undefined || combo === undefined || onCast === 0) return {};
  const { rules } = setup;
  const hits = gainingOf(rules, onCast, roller);
  const points = hits + roller.count(hits * rules.chance);
  if (points === 0) return {};
  return { combo: withPoints(combo, { at, points }, rules) };
};

/** A kill elsewhere or a cast: a cast adds its hits to the counter. */
export const onMark = (context: Context, state: Fighting, { kind, at }: TimelineEvent): Fighting =>
  kind === 'cast' ? { ...state, ...castCombo(context, state, at) } : state;
