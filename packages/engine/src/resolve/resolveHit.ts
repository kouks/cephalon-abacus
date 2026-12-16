import type { DamageType } from '@abacus/data/schema/damageType';
import type { Proc } from '@abacus/data/schema/status';

import type { BuiltAttack } from '@/build/buildAttack';
import { inflictedBy } from '@/build/inflicts';
import type { HitTrace } from '@/trace/hitTrace';

import type { Landing } from './chain';
import { chainOf } from './chain';
import type { TierChance } from './crit/critTiers';
import type { HitCrit } from './crit/hitCrit';
import { hitCrit } from './crit/hitCrit';
import { gateFactors } from './factors/gateFactors';
import { reachesTarget } from './factors/rangeFactor';
import type { Met } from './factors/layerFactors';
import { partTraced } from './parts';
import { reductionFactors } from './factors/reductionFactor';
import { leastFactors } from './leastDamage';
import type { Defence } from './defence';
import { dotsOf } from './dot/dotsOf';
import { withHookProcs } from './hookProcs';
import { rollProcs } from './procs';
import type { Roller } from './roller';
import { EXPECTED_ROLLER } from './roller';
import { armorMet } from './strips';
import { capsOf, damageOf, tierDamage, typesOf } from './tierFactors';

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
  /** How much of the hit crits, as its tier was drawn: 0 or 1. Absent: its crit chance. */
  readonly crit?: number | undefined;
};

const sum = (values: Iterable<number>) => [...values].reduce((total, value) => total + value, 0);

/** How likely the hit crits, at any tier. */
const critChanceOf = (tiers: readonly TierChance[]) =>
  sum(tiers.filter(({ tier }) => tier > 0).map(({ chance }) => chance));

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

/** A hit's damage before its procs: its crit, the layer it met, its factors and each crit tier's. */
const hitDamage = (built: BuiltAttack, at: At) => {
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
    ...reductionFactors(totals, [...composition.types.keys()], at.defence?.reduction),
    ...gateFactors(composition.types.keys(), met, isWeakPoint),
  ];
  const shared = { types, multiplier, after };
  const capped = capsOf(built, at.defence, tierDamage(shared, crit.tiers));
  const factors = [...chain, ...least, ...after, ...capped.factors];
  return { crit, met, chain, types, factors, tiers: capped.tiers };
};

/**
 * Each crit tier's damage of one hit, without its procs, DoTs or trace: what a layer it meets takes
 * (ABA-498). `resolveHit`'s tiers, at a fraction of the cost.
 */
export const hitTiers = (built: BuiltAttack, at: At): HitResult['tiers'] =>
  hitDamage(built, at).tiers;

/** Phase B (BIBLE §3): one hit on one part of a target, with the mean of its crit tiers. */
export const resolveHit = (built: BuiltAttack, at: At): HitResult => {
  const { crit, met, chain, types, factors, tiers } = hitDamage(built, at);
  const perType = new Map(types.map(({ type }) => [type, damageOf(type, factors)]));
  const roller = at.roller ?? EXPECTED_ROLLER;
  const reaches = reachesTarget(chain);
  const rolled = reaches ? rollProcs(built, at, roller) : [];
  const { procs, extra, critOnly, hooked } = withHookProcs(built, rolled, {
    roller,
    weakPoint: at.part.bodyParts.includes('weakPoint'),
    crit: reaches ? (at.crit ?? critChanceOf(crit.tiers)) : 0,
  });
  const inflicted = { procs, extra, critOnly, crit, chain, met, target: at.target };
  const dots = dotsOf(built, inflicted);
  const traced = { ...built, hooks: [...built.hooks, ...hooked] };
  const trace = {
    ...traceOf({ factors, perType, procs, dots, met, built: traced }),
    ...partTraced(at.part, at.defence?.parts),
  };
  return { perType, total: sum(perType.values()), crit, tiers, trace };
};
