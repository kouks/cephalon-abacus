import type { Layer } from '@abacus/data/schema/damageTypeRule';
import { LAYERS } from '@abacus/data/schema/damageTypeRule';
import type { Observed } from '@abacus/data/schema/goldenFixture';
import type { BreakSeen } from '@abacus/data/schema/goldenObserved';
import type { AttackMetrics, Dealt, Factor } from '@abacus/engine';

import type { Comparison } from './comparison';

type BreakResult = AttackMetrics['breaks'][number];
type OnLayers = BreakResult['hit'];

const round = (value: number) => Number(value.toPrecision(8));

/** A hit's or tick's factors, and what each layer shows and loses. */
const explainOf = ({ factors, applied }: OnLayers): string =>
  [
    ...factors.map(
      ({ name, type, value }: Factor) =>
        `${name}${type === undefined ? '' : ` ${type}`}: ${round(value)}`,
    ),
    ...applied.dealt.map(
      ({ layer, shown, applied: lost }: Dealt) => `${layer}: shows ${shown}, loses ${round(lost)}`,
    ),
  ].join('\n');

const shownOn = ({ applied }: OnLayers, layer: Layer) =>
  applied.dealt.find((entry) => entry.layer === layer)?.shown;

type Side = { readonly found: BreakResult | undefined; readonly within: number };

/** One number of the break, on a layer, against the engine's. */
const compareOn = (
  what: string,
  observed: number,
  side: Side & { pick: (found: BreakResult) => OnLayers; layer?: Layer },
): Comparison => {
  const onLayers = side.found === undefined ? undefined : side.pick(side.found);
  const layer = side.layer ?? onLayers?.layer ?? 'health';
  return {
    what,
    observed,
    computed: onLayers === undefined ? undefined : shownOn(onLayers, layer),
    tolerance: side.within,
    explain: () =>
      onLayers === undefined ? 'Nothing broke that gives a hit' : explainOf(onLayers),
  };
};

/** What the case saw of one break: its hit, its proc's first tick on each layer, a tick, and the count. */
const compareBreak = (seen: BreakSeen, found: BreakResult | undefined, within: number) => {
  const side = { found, within };
  const name = `${seen.layer} break`;
  const first = LAYERS.flatMap((layer) => {
    const observed = seen.first?.[layer];
    if (observed === undefined) return [];
    const what = `${name}, its proc's first tick shown on ${layer}`;
    return [compareOn(what, observed, { ...side, pick: (each) => each.first, layer })];
  });
  return [
    ...(seen.hit === undefined
      ? []
      : [compareOn(`${name}, its hit`, seen.hit, { ...side, pick: (each) => each.hit })]),
    ...first,
    ...(seen.tick === undefined
      ? []
      : [
          compareOn(`${name}, its proc's later tick`, seen.tick, {
            ...side,
            pick: (each) => each.tick,
          }),
        ]),
    ...(seen.ticks === undefined
      ? []
      : [
          {
            what: `${name}, its proc's ticks`,
            observed: seen.ticks,
            computed: found?.ticks,
            tolerance: 0,
          },
        ]),
  ];
};

/** What the layers the case says just broke gave, against the engine's (BIBLE §8, T-49). */
export const compareBreaks = (
  { breaks = [] }: Observed,
  { breaks: found }: AttackMetrics,
  within: number,
): readonly Comparison[] =>
  breaks.flatMap((seen) =>
    compareBreak(
      seen,
      found.find(({ layer }) => layer === seen.layer),
      within,
    ),
  );
