import type { DamageType } from '@abacus/data/schema/damageType';
import type { Library } from '@abacus/data/load/library';
import type { SimulationResult } from '@abacus/engine';

import { tierOf } from '@/graphs/tiers';
import { theme } from '@/theme/Theme.css';

import { type Dealt, inSteps, type Line, sum } from './dealtIn';
import { typeColor } from './bars';
import { byEnemy, byReached } from './dealtGroup';
import { tickLines } from './dealtTicks';
import { dealtBy } from './shots';

type Hit = SimulationResult['trace'][number];

type Base = Pick<Line, 'id' | 'label' | 'color'>;

/** A hit's damage, of one type where given; in a group, as much of it as landed, its overkill out. */
const readOf = (type?: DamageType) => (hit: Hit) =>
  (hit.kept ?? 1) *
  (type === undefined ? dealtBy(hit) : (hit.share ?? 1) * (hit.perType.get(type) ?? 0));

/** Hits' damage, of one type where given, how many dealt any, the most one dealt, and how many crit. */
const hitLine = (base: Base, hits: readonly Hit[], type?: DamageType): Line => {
  const read = readOf(type);
  const landed = hits.filter((hit) => read(hit) > 0);
  const count = sum(landed.map(({ share = 1 }) => share));
  const isDrawn = landed.some(({ critTier }) => critTier !== undefined);
  const crits = landed.filter(({ critTier = 0 }) => critTier > 0).map(({ share = 1 }) => share);
  return {
    ...base,
    amount: sum(landed.map(read)),
    hits: count,
    most: Math.max(0, ...landed.map((hit) => read(hit) / (hit.share ?? 1))),
    // A pellet crits all its types at once, so a type's crit would be its hits' again.
    ...(type === undefined && isDrawn && count > 0 && { crit: sum(crits) / count }),
  };
};

/** Each damage type the hits dealt, in the library's order. */
const typeLines = (hits: readonly Hit[], library: Library): readonly Line[] =>
  [...library.damageTypes.values()]
    .map(({ id, name }) => hitLine({ id, label: name, color: typeColor(id, library) }, hits, id))
    .filter(({ amount }) => amount > 0);

/** Direct hits, opening to their damage types, each module's extra hits, and each status's ticks. */
const bySource = (dealt: Dealt): readonly Line[] => {
  const own = dealt.hits.filter(({ extraOf }) => extraOf === undefined);
  const extras = new Map(
    dealt.hits.flatMap(({ extraOf }) => (extraOf ? [[extraOf.id, extraOf]] : [])),
  );
  return [
    {
      ...hitLine({ id: 'direct', label: 'Direct hits' }, own),
      children: typeLines(own, dealt.library),
    },
    ...[...extras.values()].map(({ id, name }) =>
      hitLine(
        { id: `extra:${id}`, label: name, color: theme.color.accent.base },
        dealt.hits.filter(({ extraOf }) => extraOf?.id === id),
      ),
    ),
    ...tickLines(dealt),
  ];
};

/** Each crit tier's hits, from the engine's steps in expected value, where a hit is a mix of them. */
const byTier = (dealt: Dealt): readonly Line[] => {
  const { step, tiers } = dealt.fight.timeline.dealt;
  const isDrawn = dealt.hits.some(({ critTier }) => critTier !== undefined);
  return [
    ...tiers.map(({ tier, values }) => {
      const base = { id: `tier-${String(tier)}`, ...tierOf(tier) };
      if (isDrawn)
        return hitLine(
          base,
          dealt.hits.filter((hit) => hit.critTier === tier),
        );
      return {
        ...base,
        amount: sum(values.filter((_, i) => inSteps(i * step, dealt.range, dealt.fight))),
      };
    }),
    ...tickLines(dealt),
  ];
};

const byType = (dealt: Dealt): readonly Line[] => [
  ...typeLines(dealt.hits, dealt.library),
  ...tickLines(dealt),
];

export const SPLITS = {
  source: bySource,
  tier: byTier,
  type: byType,
  enemy: byEnemy,
  reached: byReached,
} as const;

export type Split = keyof typeof SPLITS;
