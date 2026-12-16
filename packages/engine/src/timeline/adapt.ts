import type { DamageType } from '@abacus/data/schema/damageType';

import { aggregate } from '@/build/aggregate';
import type { BuiltAttack } from '@/build/buildAttack';
import type { Adapting } from '@/resolve/adaptation';
import type { Defence } from '@/resolve/defence';
import { reachesTarget } from '@/resolve/factors/rangeFactor';
import { SHATTER } from '@/resolve/strips';
import type { HitTrace } from '@/trace/hitTrace';

import type { EnemyState } from './enemyState';

/** The defence with the types the enemy resists now and the base armor it lost, as the fight has it. */
export const facingNow = (defence: Defence, { adaptation, shattered }: EnemyState): Defence => {
  const met = shattered === undefined ? defence : { ...defence, shattered };
  return defence.adaptation === undefined || adaptation === undefined
    ? met
    : { ...met, adaptation: { ...defence.adaptation, adapted: adaptation.adapted } };
};

type Landed = {
  readonly hit: { readonly perType: ReadonlyMap<DamageType, number> };
  readonly amount: number;
};

/** The damage of each type that hits dealt, as much of each as it is. */
export const receivedBy = (hits: readonly Landed[]): readonly (readonly [DamageType, number])[] =>
  hits.flatMap(({ hit, amount }) =>
    [...hit.perType].map(([type, damage]) => [type, damage * amount] as const),
  );

const tallied = (
  sofar: ReadonlyMap<DamageType, number>,
  received: Iterable<readonly [DamageType, number]>,
  { rule }: Adapting,
) => {
  const tally = new Map(sofar);
  for (const [type, damage] of received) {
    if (!rule.ignores.includes(type)) tally.set(type, (tally.get(type) ?? 0) + damage);
  }
  return tally;
};

/** The gates of health lost it has passed: 25%, 45%, 65% and 80% on Sentients. */
const gatesPassed = ({ rule, most }: Adapting, health: number) =>
  rule.gates.filter((gate) => 1 - health / most >= gate).length;

/**
 * The enemy after it took this damage by type (BIBLE §10): at each gate it passes, it adapts to the
 * type it took most since the last gate, the next type in that order if it passes two at once, and
 * the tally starts again. The hit that passes a gate lands in full first (the wiki's Sentient page).
 */
export const adaptedAfter = (
  state: EnemyState,
  received: Iterable<readonly [DamageType, number]>,
  { adaptation }: Defence,
): EnemyState => {
  if (adaptation === undefined) return state;
  const sofar = state.adaptation ?? { adapted: adaptation.adapted, tally: new Map() };
  const tally = tallied(sofar.tally, received, adaptation);
  const due = gatesPassed(adaptation, state.left.health) - sofar.adapted.length;
  if (due <= 0) return { ...state, adaptation: { adapted: sofar.adapted, tally } };
  const next = [...tally]
    .filter(([type, damage]) => damage > 0 && !sofar.adapted.includes(type))
    .sort(([, a], [, b]) => b - a)
    .slice(0, due)
    .map(([type]) => type);
  return { ...state, adaptation: { adapted: [...sofar.adapted, ...next], tally: new Map() } };
};

type Shattering = {
  readonly amount: number;
  readonly built: Pick<BuiltAttack, 'totals' | 'composition'>;
  readonly hit: { readonly trace: Pick<HitTrace, 'factors' | 'extraOf'> };
};

/**
 * The base armor a hit takes off for good (Shattering Impact's page, ABA-507): where its attack has
 * any Impact, with no proc needed, if it gets to the enemy. An extra hit takes none.
 * shortcut: Melee Duplicate's copy, which doubles it on base crits, is an extra hit, so it adds none.
 */
const shatterOf = ({ amount, built, hit }: Shattering): number => {
  const total = built.totals.get(SHATTER);
  if (total === undefined || hit.trace.extraOf !== undefined) return 0;
  const hasImpact = (built.composition.types.get('impact')?.quantized ?? 0) > 0;
  return hasImpact && reachesTarget(hit.trace.factors) ? amount * aggregate(total, 0) : 0;
};

/** The enemy after hits: the base armor they took off adds to what it lost before. */
export const shatteredBy = (state: EnemyState, hits: readonly Shattering[]): EnemyState => {
  const added = hits.reduce((sum, hit) => sum + shatterOf(hit), 0);
  return added > 0 ? { ...state, shattered: (state.shattered ?? 0) + added } : state;
};
