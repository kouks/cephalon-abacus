import { LAYERS } from '@abacus/data/schema/damageTypeRule';
import type { Observed, Tolerance } from '@abacus/data/schema/goldenFixture';
import { COLOURS } from '@abacus/data/schema/goldenObserved';
import type { AttackMetrics } from '@abacus/engine';

import type { Comparison } from './comparison';

const round = (value: number) => Number(value.toPrecision(8));

type Extras = AttackMetrics['shots'][number]['shot']['hits'][number]['extras'];

const explainExtra = (extra: Extras[number] | undefined) =>
  extra === undefined
    ? 'The hit makes no extra hit'
    : extra.hit.trace.factors
        .map(({ name, type, value }) => `${name} ${type ?? ''} ${round(value)}`)
        .join('\n');

/** The DoTs of one status of every extra hit, ticking as the one number the game showed (T-119). */
const compareAllTicks = (
  seen: Observed['extrasTick'],
  made: Extras,
  tolerance: number,
): readonly Comparison[] => {
  if (seen === undefined) return [];
  const dots = made.flatMap(({ hit }) =>
    hit.trace.dots.filter((dot) => dot.status === seen.status),
  );
  const computed = dots.reduce((sum, dot) => sum + dot.count * dot.chance * dot.damage, 0);
  const what = `the ${seen.status} tick of all the extra hits`;
  const explain = () => dots.map(({ seed, damage }) => `seed ${seed} ticks ${damage}`).join('\n');
  return [{ what, observed: seen.shown, computed, tolerance, explain }];
};

/**
 * The extra hits of a hit of each colour, of the attack whose hits were read, each layer's number
 * against the engine's (BIBLE §13).
 */
export const compareExtras = (
  { extras = [], extrasTick }: Observed,
  attack: AttackMetrics,
  { hits = 0 }: Tolerance,
): readonly Comparison[] => {
  const made = attack.shots[0]?.shot.hits[0]?.extras ?? [];
  const each = extras.flatMap(({ colour, nth = 1, shown, tick }) => {
    const extra = made[nth - 1];
    const tier = extra?.dealt.find((each) => each.tier === COLOURS.indexOf(colour));
    const explain = () => explainExtra(extra);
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
  return [...each, ...compareAllTicks(extrasTick, made, hits)];
};
