import type { Library } from '@abacus/data/load/library';
import type { Attack } from '@abacus/data/schema/attack';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Assumptions } from '@/assumptions';
import { combineElements } from '@/build/elements/combineElements';
import type { FinalElement } from '@/build/elements/types';
import type { ModdedStat } from '@/build/stats/moddedStat';
import type { StatStep, StepPart } from '@/build/steps';
import type { BucketTotals } from '@/build/totalBuckets';
import { convertedShares } from '@/build/converts';
import type { Contribution, Conversion } from '@/build/types';

import { baseDamage, progenitorOf } from './baseDamage';
import { elementSources, physicalSources } from './elementSources';
import { modBase } from './modBase';
import { pairPhysical } from './pairPhysical';
import { physicalShares } from './physicalShares';
import { quantize } from './quantize';
import { damageOf, elementalType, physicalTypes, typeSteps } from './typeSteps';

/** One damage type of a hit, as shares of total base damage and as damage. */
export type TypeDamage = {
  /** Before quantization, as the arsenal shows it. */
  readonly ratio: number;
  readonly quantized: number;
  /** quantized × modded base damage, before anything the target does. */
  readonly damage: number;
  /** The physical or elemental bonuses behind it. */
  readonly effects: readonly Contribution[];
  /** What its ratio is made of: its own share and each bonus. */
  readonly parts: readonly StepPart[];
  /** From its own amount to its unquantized damage, as the arsenal shows it (ABA-582). */
  readonly steps: readonly StatStep[];
};

type ByType<Value> = ReadonlyMap<DamageType, Value>;

/** The damage of one hit by type, and how it came about (BIBLE §6). */
export type Composition = {
  /** Total base damage × (1 + damage.base). Statuses scale with this, unquantized. */
  readonly moddedBase: ModdedStat;
  /** The modded base times every type's share: the damage the arsenal totals (ABA-582). */
  readonly damage: ModdedStat;
  readonly types: ByType<TypeDamage>;
  /** Each physical type's share of base damage, and its bonuses. */
  readonly physical: ByType<ModdedStat>;
  /** Each element, and the bonuses that formed it. */
  readonly elements: readonly FinalElement[];
  /** How likely a proc is to be of each type, relative to the others. */
  readonly procWeights: ByType<number>;
  /** The status each type in procWeights procs, by its id in statuses.json. */
  readonly procStatuses: ByType<string>;
};

type Context = {
  readonly build: Scenario['build'];
  readonly library: Library;
  readonly contributions: readonly Contribution[];
  readonly totals: BucketTotals;
  readonly assumptions: Assumptions;
  /** What modules convert after the mods: Reactive Storm's Impact (ABA-544). Absent: none. */
  readonly converts?: readonly Conversion[];
};

/** The status each type procs. A type that procs none is out of the pool, as an immune one is. */
const statusesOf = (types: ByType<TypeDamage>, { damageTypes }: Library): ByType<string> =>
  new Map(
    [...types.keys()].flatMap((type) => {
      const status = damageTypes.get(type)?.proc;
      return status === undefined ? [] : [[type, status] as const];
    }),
  );

/** A type quantized to zero can't proc (T-14). */
const weigh = (
  types: ByType<TypeDamage>,
  statuses: ByType<string>,
  { procWeightsQuantized }: Assumptions,
) =>
  new Map(
    [...types]
      .filter(([type]) => statuses.has(type))
      .map(
        ([type, { ratio, quantized }]) => [type, procWeightsQuantized ? quantized : ratio] as const,
      )
      .filter(([, weight]) => weight > 0),
  );

/** Base damage, its physical and elemental bonuses, quantized, times damage bonuses (BIBLE §6). */
export const composeDamage = (weapon: Weapon, attack: Attack, context: Context): Composition => {
  const base = baseDamage(attack, progenitorOf(weapon, context.build));
  const moddedBase = modBase(base.total, context.totals, attack);
  const physical = physicalShares(base, context);
  const { explanation: elements } = combineElements(
    elementSources(weapon, base, context),
    context.library.damageTypes,
  );

  const paired = pairPhysical(
    [...physicalTypes(physical), ...elements.map(elementalType)],
    physicalSources(weapon, context),
    context.library.damageTypes,
  );
  const shares = convertedShares(paired, context.converts ?? []);
  const types = new Map(
    shares.map((share) => {
      const { type, ratio, effects, parts } = share;
      const quantized = quantize(ratio);
      const steps = typeSteps(share, physical, moddedBase);
      return [
        type,
        { ratio, quantized, damage: quantized * moddedBase.value, effects, parts, steps },
      ];
    }),
  );
  const procStatuses = statusesOf(types, context.library);
  const procWeights = weigh(types, procStatuses, context.assumptions);
  const damage = damageOf(moddedBase, { types, physical, elements });
  return { moddedBase, damage, types, physical, elements, procWeights, procStatuses };
};

/** The composition with its modded base from these totals: what status types on the target add (BIBLE §5). */
export const rebased = (
  composition: Composition,
  totals: BucketTotals,
  attack: Attack,
): Composition => {
  const moddedBase = modBase(composition.moddedBase.base, totals, attack);
  const { physical } = composition;
  const types = new Map(
    [...composition.types].map(([type, entry]) => {
      const steps = typeSteps({ type, ...entry }, physical, moddedBase);
      return [type, { ...entry, damage: entry.quantized * moddedBase.value, steps }];
    }),
  );
  const damage = damageOf(moddedBase, { ...composition, types });
  return { ...composition, moddedBase, damage, types };
};
