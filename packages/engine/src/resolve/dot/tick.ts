import { must } from '@abacus/data/assert';
import type { Layer } from '@abacus/data/schema/damageTypeRule';
import { LAYERS } from '@abacus/data/schema/damageTypeRule';

import { aggregate, joinTotals } from '@/build/aggregate';
import type { Assumptions } from '@/assumptions';
import type { DotRule } from '@/build/dotRules';
import { memberTotal } from '@/build/stats/moddedStat';
import type { BucketTotals } from '@/build/totalBuckets';
import { adaptationFactors, tickHitCap } from '@/resolve/adaptation';
import type { Defence } from '@/resolve/defence';
import { tickAttenuation } from '@/resolve/attenuation';
import { amplifierFactor, overguardFactors } from '@/resolve/factors/amplifierFactor';
import { bodyshotFactor, factionFactor, headshotFactor } from '@/resolve/factors/bonusFactors';
import { effectsOf, factor } from '@/resolve/factors/factor';
import type { Met } from '@/resolve/factors/layerFactors';
import { layerFactors } from '@/resolve/factors/layerFactors';
import { reductionFactor } from '@/resolve/factors/reductionFactor';
import { vulnerabilityFactors } from '@/resolve/factors/typeFactors';
import type { Target } from '@/resolve/target';
import type { Factor } from '@/trace/hitTrace';

/** What a tick reads: the build's bonuses for procs, the hit's totals with what the enemy takes, and the enemy. */
export type TickContext = {
  readonly procTotals: BucketTotals;
  readonly totals: BucketTotals;
  readonly target: Target;
  readonly met: Met | undefined;
  readonly assumptions: Assumptions;
};

const elementFactor = (procTotals: BucketTotals, { elements }: DotRule): Factor => {
  const [first, ...rest] = elements.map((type) =>
    memberTotal(procTotals, `damage.element.${type}`),
  );
  if (first === undefined) return factor('element', 1);
  const bonus = joinTotals(first, ...rest);
  return factor('element', aggregate(bonus, 1), effectsOf([bonus]));
};

export const statusDamageFactor = (procTotals: BucketTotals): Factor => {
  const total = memberTotal(procTotals, 'status.damage');
  return factor('statusDamage', aggregate(total, 1), total.contributions);
};

type Seeding = {
  readonly dot: DotRule;
  readonly statusDamage: number;
  readonly assumptions: Assumptions;
};

/**
 * The seed and its +1. Status damage multiplies the seed alone (T-55): seed × status damage + 1,
 * which is the seed + 1 ÷ status damage before the status damage factor. With statusDamageOnTheOne,
 * it multiplies both, as the wiki's formula has it. With no status damage, nothing to keep. A fuse
 * has no +1: Blast's goes off for 30% of its seed (the wiki's Damage/Calculation page).
 */
const seedFactor = (seed: number, { dot, statusDamage, assumptions }: Seeding): Factor => {
  if (dot.fuse !== undefined) return factor('seed', seed);
  const isOnTheOne = assumptions.statusDamageOnTheOne || statusDamage <= 0;
  return factor('seed', isOnTheOne ? seed + 1 : seed + 1 / statusDamage);
};

/**
 * (seed × (1 + status damage) + 1) × c × (1 + element) × (1 + faction) × (1 + headshot damage) ×
 * (1 + body shot damage): faction, headshot and body shot damage a second time.
 */
export const attackerSide = (
  dot: DotRule,
  seed: number,
  context: Pick<TickContext, 'procTotals' | 'target' | 'assumptions'>,
): readonly Factor[] => {
  const statusDamage = statusDamageFactor(context.procTotals);
  return [
    seedFactor(seed, { dot, statusDamage: statusDamage.value, assumptions: context.assumptions }),
    factor('coefficient', dot.coefficient),
    elementFactor(context.procTotals, dot),
    factionFactor(context.procTotals, context.target),
    headshotFactor(context.procTotals),
    bodyshotFactor(context.procTotals),
    statusDamage,
  ];
};

/** The first layer from the one the hit met that the tick's type damages: Toxin's skips shields. */
export const tickLayer = (dot: DotRule, { layer, rules }: Defence): Layer =>
  must(
    LAYERS.slice(LAYERS.indexOf(layer)).find(
      (each) => rules.get(dot.dealsAs)?.layers[each] !== undefined,
    ),
    'Every type that ticks damages health',
  );

/**
 * The enemy's side on the layer the tick meets: the faction's weakness to the type the tick deals
 * (T-8: Gas's to Gas, and none to a bleed's Cinematic, T-23), the layer, armor, Viral or Magnetic, bonuses on Overguard,
 * and reductions.
 */
export const targetSide = (
  dot: DotRule,
  context: Pick<TickContext, 'totals' | 'target' | 'met'>,
): readonly Factor[] => {
  const { met, totals } = context;
  return [
    ...vulnerabilityFactors([dot.dealsAs], context.target, met),
    ...adaptationFactors([dot.dealsAs], met?.defence.adaptation),
    ...layerFactors([dot.dealsAs], met),
    amplifierFactor(totals, met),
    ...overguardFactors(totals, met),
    reductionFactor(totals, met?.defence.reduction, dot.dealsAs),
  ];
};

/** The bonuses a stack's ticks take besides its seed: element, faction, headshot and status damage. */
export const bonusesOf = (
  dot: DotRule,
  { procTotals, target }: Pick<TickContext, 'procTotals' | 'target'>,
) =>
  elementFactor(procTotals, dot).value *
  factionFactor(procTotals, target).value *
  headshotFactor(procTotals).value *
  bodyshotFactor(procTotals).value *
  statusDamageFactor(procTotals).value;

/** In binary32, step by step, as the game works the attacker's side (the wiki's Damage/Calculation page). */
export const f32Product = (factors: readonly Factor[]): number =>
  factors.reduce((product, { value }) => Math.fround(product * Math.fround(value)), 1);

export const product = (factors: readonly Factor[]): number =>
  factors.reduce((total, { value }) => total * value, 1);

/** One tick of a DoT proc with this seed on the first layer it damages, and every factor (BIBLE §8). */
export const tickOf = (dot: DotRule, seed: number, context: TickContext) => {
  const { met } = context;
  const at =
    met === undefined
      ? undefined
      : { ...met, defence: { ...met.defence, layer: tickLayer(dot, met.defence) } };
  const attacker = attackerSide(dot, seed, context);
  const target = targetSide(dot, { ...context, met: at });
  const damage = f32Product(attacker) * product(target);
  const capped = [
    ...tickAttenuation(met?.defence.attenuation, damage),
    ...(at === undefined
      ? []
      : tickHitCap({ ...at.defence, health: at.defence.left.health }, damage)),
  ];
  return { factors: [...attacker, ...target, ...capped], damage: damage * product(capped) };
};
