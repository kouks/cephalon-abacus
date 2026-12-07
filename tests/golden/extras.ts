import { LAYERS } from '@abacus/data/schema/damageTypeRule';
import type { Observed, Tolerance } from '@abacus/data/schema/goldenFixture';
import { COLOURS } from '@abacus/data/schema/goldenObserved';
import type { AttackMetrics } from '@abacus/engine';

import type { Comparison } from './comparison';

const round = (value: number) => Number(value.toPrecision(8));

/**
 * The extra hits of a hit of each colour, of the attack whose hits were read, each layer's number
 * against the engine's (BIBLE §13).
 */
export const compareExtras = (
  { extras = [] }: Observed,
  attack: AttackMetrics,
  { hits = 0 }: Tolerance,
): readonly Comparison[] =>
  extras.flatMap(({ colour, shown, tick }) => {
    const extra = attack.shots[0]?.shot.hits[0]?.extras[0];
    const tier = extra?.dealt.find((each) => each.tier === COLOURS.indexOf(colour));
    const explain = () =>
      extra === undefined
        ? 'The hit makes no extra hit'
        : extra.hit.trace.factors
            .map(({ name, type, value }) => `${name} ${type ?? ''} ${round(value)}`)
            .join('\n');
    const dot = extra?.hit.trace.dots.find((each) => each.tier === COLOURS.indexOf(colour));
    const ticks: readonly Comparison[] =
      tick === undefined
        ? []
        : [
            {
              what: `a tick of the extra hit of a ${colour} hit`,
              observed: tick,
              computed: dot?.damage,
              tolerance: hits,
              explain,
            },
          ];
    return [
      ...LAYERS.flatMap((layer): readonly Comparison[] => {
        const observed = shown[layer];
        if (observed === undefined) return [];
        const computed = tier?.dealt.find((entry) => entry.layer === layer)?.shown;
        const what = `the extra hit of a ${colour} hit, shown on ${layer}`;
        return [{ what, observed, computed, tolerance: hits, explain }];
      }),
      ...ticks,
    ];
  });
