import type { DamageType } from '@abacus/data/schema/damageType';

import type { FinalElement, PlacedSource } from '@/build/elements/types';
import type { ModdedStat } from '@/build/stats/moddedStat';
import type { StatStep, StepPart } from '@/build/steps';
import { scaledSteps } from '@/build/steps';

type ByType<Value> = ReadonlyMap<DamageType, Value>;

/** A type's share of base damage, and what it is made of. */
type Share = {
  readonly type: DamageType;
  readonly ratio: number;
  readonly parts: readonly StepPart[];
};

/** A physical type's share after its bonuses: one part, the attack's own. */
const physicalParts = (type: DamageType, { value }: ModdedStat): readonly StepPart[] => [
  { value, type, origin: 'innate' },
];

const sourcePart = ({ ratio, element, contribution, origin }: PlacedSource): StepPart =>
  contribution === undefined
    ? { value: ratio, type: element, origin: origin === 'progenitor' ? origin : 'innate' }
    : { value: ratio, type: element, contribution };

/** An element's sources: each bonus, and the attack's own share of it (its own, its Valence). */
const elementParts = ({ parts }: FinalElement): readonly StepPart[] =>
  parts.flatMap(({ sources }) => sources.map(sourcePart));

/** Each physical type's share after its bonuses, and the bonuses. */
export const physicalTypes = (physical: ByType<ModdedStat>) =>
  [...physical].map(([type, stat]) => {
    const effects = stat.totals.flatMap(({ contributions }) => contributions);
    return { type, ratio: stat.value, effects, parts: physicalParts(type, stat) };
  });

/** An element's share, the bonuses that formed it, and its sources. */
export const elementalType = (final: FinalElement) => {
  const sources = final.parts.flatMap((part) => part.sources);
  const effects = sources.flatMap((source) => source.contribution ?? []);
  return { type: final.element, ratio: final.ratio, effects, parts: elementParts(final) };
};

/** A physical type no pairing or conversion took: its one part is its own. */
const ownOf = ({ type, parts }: Share, physical: ByType<ModdedStat>) => {
  const [only] = parts;
  const isOwn = parts.length === 1 && only?.contribution === undefined && only?.type === type;
  return isOwn ? physical.get(type) : undefined;
};

/**
 * A type's steps to its unquantized damage, as the arsenal shows it (BIBLE §6): a physical type's own
 * amount through the base's bonuses, then its own bonuses; any other the modded base times its parts.
 */
export const typeSteps = (
  share: Share,
  physical: ByType<ModdedStat>,
  moddedBase: ModdedStat,
): readonly StatStep[] => {
  const own = ownOf(share, physical);
  if (own !== undefined) {
    return [
      ...scaledSteps(moddedBase.steps, own.base),
      ...scaledSteps(own.steps, moddedBase.value),
    ];
  }
  const { ratio, parts } = share;
  return [{ how: 'share', from: moddedBase.value, value: ratio * moddedBase.value, parts }];
};

/**
 * What the types add to the attack's own: each elemental bonus, each physical bonus by its type's
 * share, and what is spread over the physical types (Phoenix Talons) as itself.
 */
const bonusParts = (physical: ByType<ModdedStat>, elements: readonly FinalElement[]) => {
  const stats = [...physical];
  const own = stats.flatMap(([type, { base, totals }]) =>
    (totals[0]?.contributions ?? []).map((contribution): StepPart => ({
      value: contribution.value * base,
      contribution,
      type,
      scaled: { by: base, why: 'share' },
    })),
  );
  const spread = stats.find(([, { totals }]) => totals.length > 1)?.[1].totals[1];
  const spreadParts = (spread?.contributions ?? []).map((contribution) => ({
    value: contribution.value,
    contribution,
  }));
  const added = elements.flatMap(elementParts).filter((part) => part.contribution !== undefined);
  return [...added, ...own, ...spreadParts];
};

/** Damage as the arsenal totals it: the modded base, times every type's share (BIBLE §6). */
export const damageOf = (
  moddedBase: ModdedStat,
  {
    types,
    physical,
    elements,
  }: {
    readonly types: ByType<{ readonly ratio: number }>;
    readonly physical: ByType<ModdedStat>;
    readonly elements: readonly FinalElement[];
  },
): ModdedStat => {
  const shares = [...types.values()].reduce((sum, { ratio }) => sum + ratio, 0);
  const value = shares * moddedBase.value;
  const parts = bonusParts(physical, elements);
  const bonuses = { how: 'stack' as const, from: moddedBase.value, value, parts };
  const steps = value === moddedBase.value ? moddedBase.steps : [...moddedBase.steps, bonuses];
  return { base: moddedBase.base, value, totals: moddedBase.totals, steps };
};
