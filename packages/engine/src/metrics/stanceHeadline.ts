import type { HitTrace } from '@/trace/hitTrace';

import type { AttackMetrics, Headline } from './attackMetrics';
import type { StanceCombo } from './stanceCombo';

/** A swing's hits, each at the time its swing starts in the combo. */
const tracesOf = ({ swings }: StanceCombo): readonly HitTrace[] =>
  swings.flatMap(({ at = 0, hits }) =>
    hits.flatMap(({ trace }) => trace.map((each) => ({ ...each, t: at }))),
  );

type Totals = { readonly perCombo: number; readonly dps: number };

const perSwing = ({ perCombo, dps }: Totals, swings: number, lifetime: number): Headline => ({
  perShot: perCombo / swings,
  burstDps: dps,
  sustainedDps: dps,
  lifetimeDamage: perCombo === 0 ? 0 : lifetime,
});

/** A combo with a time: a swing on average, and the combo's DPS in place of 1 ÷ attack speed. */
const headlineOf = (
  { perCombo, dps, dot, swings }: StanceCombo,
  chosen: Pick<AttackMetrics, 'lifetimeDamage' | 'dot'>,
) =>
  dps === undefined || dot.dps === undefined
    ? {}
    : {
        ...perSwing({ perCombo, dps }, swings.length, chosen.lifetimeDamage),
        dot: perSwing(
          { perCombo: dot.perCombo, dps: dot.dps },
          swings.length,
          chosen.dot.lifetimeDamage,
        ),
      };

/**
 * What a stance's combo makes of a build's result (BIBLE §12): the combo, its hits as the trace,
 * and, if it has a time, the headline.
 */
export const stanceResult = (
  stance: StanceCombo | undefined,
  chosen: Pick<AttackMetrics, 'lifetimeDamage' | 'dot'>,
) =>
  stance === undefined ? {} : { stance, trace: tracesOf(stance), ...headlineOf(stance, chosen) };
