import type { DamageType } from '@abacus/data/schema/damageType';
import type { Proc } from '@abacus/data/schema/status';

import type { BuiltAttack } from '@/build/buildAttack';
import { inflictedBy } from '@/build/inflicts';
import type { Factor, HitTrace } from '@/trace/hitTrace';

import { hitCapped } from './adaptation';
import { attenuated } from './attenuation';
import type { Landing } from './chain';
import { chainOf } from './chain';
import type { TierChance } from './crit/critTiers';
import type { HitCrit } from './crit/hitCrit';
import { hitCrit } from './crit/hitCrit';
import { gateFactors } from './factors/gateFactors';
import { reachesTarget } from './factors/rangeFactor';
import type { Met } from './factors/layerFactors';
import { partTraced } from './parts';
import { reductionFactor } from './factors/reductionFactor';
import type { TypeDamage } from './leastDamage';
import { leastFactors, tierTypes } from './leastDamage';
import type { Defence } from './defence';
import { dotsOf } from './dot/dotsOf';
import { rollProcs } from './procs';
import type { Roller } from './roller';
import { EXPECTED_ROLLER } from './roller';
import { armorMet } from './strips';

export type HitResult = {
  readonly perType: ReadonlyMap<DamageType, number>;
  readonly total: number;
  readonly crit: HitCrit;
  /** The number each crit tier shows: white, yellow, orange… and its damage by type. */
  readonly tiers: readonly (TierChance & {
    readonly total: number;
    readonly perType: ReadonlyMap<DamageType, number>;
  })[];
  readonly trace: HitTrace;
};

type At = Landing & {
  /** The layer it meets, and the armor. Absent: bare health, as on the neutral dummy. */
  readonly defence?: Defence | undefined;
  /** How the procs are rolled. Absent: in expected value. */
  readonly roller?: Roller | undefined;
};

const damageOf = (type: DamageType, factors: readonly Factor[]) =>
  factors
    .filter((entry) => entry.type === undefined || entry.type === type)
    .reduce((product, { value }) => product * value, 1);

const sum = (values: Iterable<number>) => [...values].reduce((total, value) => total + value, 0);

/** Each type before crits, and whether armor reduced it. */
const typesOf = (types: readonly DamageType[], chain: readonly Factor[]): readonly TypeDamage[] => {
  const withoutCrit = chain.filter(({ name }) => name !== 'crit' && name !== 'attrition');
  return types.map((type) => ({
    type,
    white: damageOf(type, withoutCrit),
    isArmored: chain.some(
      (entry) => entry.name === 'armor' && entry.type === type && entry.value < 1,
    ),
  }));
};

/** Each type's damage, times the factors that come after the least of 1. */
const reduced = (byType: ReadonlyMap<DamageType, number>, after: readonly Factor[]) =>
  new Map([...byType].map(([type, damage]) => [type, damage * damageOf(type, after)]));

type Traced = Pick<HitTrace, 'factors' | 'perType' | 'procs' | 'dots'> & {
  readonly met: Met | undefined;
  readonly built: Pick<BuiltAttack, 'combo' | 'switches' | 'statusTypes' | 'inflicts' | 'hooks'>;
};

const inflictedOf = (procs: readonly Proc[], inflicts: BuiltAttack['inflicts']) => {
  const inflicted = inflictedBy(procs, inflicts);
  return inflicted.length === 0 ? {} : { inflicted };
};

/** The layer the hit met, its armor after strips, a melee weapon's combo, the switches and status types. */
const traceOf = ({ factors, perType, procs, dots, met, built }: Traced): HitTrace => ({
  t: 0,
  pellet: 0,
  factors,
  perType,
  layer: met?.defence.layer ?? 'health',
  procs,
  dots,
  ...inflictedOf(procs, built.inflicts),
  ...(built.hooks.length === 0 ? {} : { hooks: built.hooks }),
  ...(met === undefined ? {} : { armor: met.armor.value }),
  ...(built.combo === undefined ? {} : { combo: built.combo }),
  ...(built.switches === undefined ? {} : { switches: built.switches }),
  ...(built.statusTypes === undefined ? {} : { statusTypes: built.statusTypes }),
});

type Tiers = HitResult['tiers'];

/** A boss's cap on the trigger, then a Sentient's on its health, each tier on its own (BIBLE §10). */
const capsOf = (built: BuiltAttack, defence: Defence | undefined, tiers: Tiers) => {
  const attenuation = attenuated(built, defence?.attenuation, tiers);
  const health = defence?.left.health ?? Number.POSITIVE_INFINITY;
  const where = { ...defence, layer: defence?.layer ?? 'health', health } as const;
  const most = hitCapped(attenuation.tiers, where);
  return { tiers: most.tiers, factors: [...attenuation.factors, ...most.factors] };
};

/** Phase B (BIBLE §3): one hit on one part of a target, with the mean of its crit tiers. */
export const resolveHit = (built: BuiltAttack, at: At): HitResult => {
  const { attack, totals, assumptions, composition } = built;
  const crit = hitCrit(attack, { ...at.part, totals, assumptions });
  const met =
    at.defence === undefined
      ? undefined
      : { defence: at.defence, armor: armorMet(at.defence, built) };
  const chain = chainOf(built, at, { crit, met });
  const types = typesOf([...composition.types.keys()], chain);
  const multiplier = crit.multiplier.value;
  const least = leastFactors(types, { tiers: crit.tiers, multiplier });
  const isWeakPoint = at.part.bodyParts.includes('weakPoint');
  const after = [
    reductionFactor(totals, at.defence?.reduction),
    ...gateFactors(composition.types.keys(), met, isWeakPoint),
  ];
  const capped = capsOf(
    built,
    at.defence,
    crit.tiers.map((share) => {
      const byType = reduced(tierTypes(types, share, multiplier), after);
      return { ...share, total: sum(byType.values()), perType: byType };
    }),
  );
  const factors = [...chain, ...least, ...after, ...capped.factors];
  const perType = new Map(types.map(({ type }) => [type, damageOf(type, factors)]));
  const { tiers } = capped;
  const roller = at.roller ?? EXPECTED_ROLLER;
  const procs = reachesTarget(chain) ? rollProcs(built, at, roller) : [];
  const dots = dotsOf(built, { procs, crit, chain, met, target: at.target });
  const trace = {
    ...traceOf({ factors, perType, procs, dots, met, built }),
    ...partTraced(at.part, at.defence?.parts),
  };
  return { perType, total: sum(perType.values()), crit, tiers, trace };
};
